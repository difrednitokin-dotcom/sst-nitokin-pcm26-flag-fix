package main

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"sort"
	"strings"
	"syscall"
	"unsafe"
)

var kernel = syscall.NewLazyDLL("kernel32.dll")

func k(n string, args ...uintptr) uintptr { r, _, _ := kernel.NewProc(n).Call(args...); return r }
func wide(s string) *uint16               { p, _ := syscall.UTF16PtrFromString(s); return p }

type procEntry struct {
	Size, Usage, PID        uint32
	Heap                    uintptr
	Module, Threads, Parent uint32
	Pri                     int32
	Flags                   uint32
	Exe                     [260]uint16
}

func processGuard() error {
	h := k("CreateToolhelp32Snapshot", 2, 0)
	if h == ^uintptr(0) {
		return errors.New("Не удалось проверить процессы")
	}
	defer k("CloseHandle", h)
	p := procEntry{Size: uint32(unsafe.Sizeof(procEntry{}))}
	if k("Process32FirstW", h, uintptr(unsafe.Pointer(&p))) == 0 {
		return errors.New("Не удалось проверить процессы")
	}
	for {
		n := strings.ToLower(syscall.UTF16ToString(p.Exe[:]))
		if n == "pcm.exe" || n == "pcm-win64-shipping.exe" || n == "pcm26.exe" || n == "pcm-win64-test.exe" {
			return errors.New("Закройте PCM 26 перед изменением флага")
		}
		if k("Process32NextW", h, uintptr(unsafe.Pointer(&p))) == 0 {
			break
		}
	}
	return nil
}

var decoderRoot string
var allowDecoderDownload bool
var decoderProc uintptr
var decoderHandle uintptr
var decoderTemp string
var decoderInitError error
var decoderAttempted bool
var decoderName = regexp.MustCompile(`(?i)^oo2core_[0-9]+_win64\.dll$`)

func setDecoderRoot(root string) {
	if decoderHandle != 0 {
		k("FreeLibrary", decoderHandle)
	}
	if decoderTemp != "" {
		os.RemoveAll(decoderTemp)
	}
	decoderRoot = root
	decoderProc = 0
	decoderHandle = 0
	decoderTemp = ""
	decoderInitError = nil
	decoderAttempted = false
}
func initDecoder() error {
	exe, e := os.Executable()
	if e != nil {
		return e
	}
	dir := filepath.Dir(exe)
	var candidates []string
	// Prefer the known decoder next to the executable or in its private cache.
	for _, base := range []string{dir, decoderCacheDir(), decoderRoot} {
		if base == "" {
			continue
		}
		if base == decoderRoot {
			filepath.WalkDir(base, func(p string, d os.DirEntry, e error) error {
				if e != nil {
					return nil
				}
				if !d.IsDir() && decoderName.MatchString(d.Name()) && d.Type().IsRegular() {
					candidates = append(candidates, p)
				}
				return nil
			})
		} else {
			files, _ := os.ReadDir(base)
			for _, d := range files {
				if !d.IsDir() && decoderName.MatchString(d.Name()) && d.Type().IsRegular() {
					candidates = append(candidates, filepath.Join(base, d.Name()))
				}
			}
		}
	}
	// Recover a decoder prepared by a previous version in a download folder.
	if home, err := os.UserHomeDir(); err == nil {
		for _, name := range []string{"Downloads", "Desktop"} {
			base := filepath.Join(home, name)
			count := 0
			filepath.WalkDir(base, func(p string, d os.DirEntry, e error) error {
				if e != nil {
					return nil
				}
				count++
				if count > 20000 {
					return filepath.SkipAll
				}
				rel, _ := filepath.Rel(base, p)
				if d.IsDir() && strings.Count(rel, string(filepath.Separator)) >= 3 {
					return filepath.SkipDir
				}
				if !d.IsDir() && d.Type().IsRegular() && decoderName.MatchString(d.Name()) {
					candidates = append(candidates, p)
				}
				return nil
			})
		}
	}
	var dll []byte
	var issues []string
	for _, p := range candidates {
		b, e := readBoundedFile(p, 16<<20)
		if e == nil && hashBytes(b) == decoderSHA {
			dll = b
			break
		}
		issues = append(issues, filepath.Base(p)+": SHA-256 не совпадает или файл недоступен")
	}
	if dll == nil {
		files, _ := os.ReadDir(dir)
		for _, f := range files {
			name := strings.ToLower(f.Name())
			if f.IsDir() || !strings.HasPrefix(name, "pcm26_nitokin_ru_setup_") || !strings.HasSuffix(name, ".exe") {
				continue
			}
			b, e := readBoundedFile(filepath.Join(dir, f.Name()), 128<<20)
			if e == nil {
				dll, e = embeddedDecoder(b, decoderSHA)
			}
			if e == nil && dll != nil {
				break
			}
			issues = append(issues, f.Name()+": Oodle payload не найден")
		}
	}
	if dll == nil && allowDecoderDownload {
		dll, e = downloadDecoder()
		if e != nil {
			issues = append(issues, "Загрузка Oodle: "+e.Error())
		}
	}
	if dll == nil {
		sort.Strings(issues)
		return fmt.Errorf("Oodle 2.9.10 не найден. Запустите PREPARE_OODLE.cmd или поместите полный PCM26_NITOKIN_RU_Setup_v1.7.exe рядом с Flag Fix. %s", strings.Join(issues, "; "))
	}
	if e = cacheVerifiedDecoder(decoderCacheDir(), dll, decoderSHA); e != nil {
		// A read-only cache must not prevent use of an already verified decoder.
		// Loading still uses a private temporary directory and rechecks the hash.
	}
	decoderTemp, e = os.MkdirTemp("", "PCM26-FlagFix-Oodle-")
	if e != nil {
		return e
	}
	p := filepath.Join(decoderTemp, "oo2core_9_win64.dll")
	if e = os.WriteFile(p, dll, 0600); e != nil {
		return e
	}
	b, e := os.ReadFile(p)
	if e != nil || hashBytes(b) != decoderSHA {
		return errors.New("Oodle: проверка SHA-256 не пройдена")
	}
	h := k("LoadLibraryExW", uintptr(unsafe.Pointer(wide(p))), 0, 0x100|0x800)
	if h == 0 {
		return errors.New("Не удалось загрузить проверенный Oodle DLL")
	}
	decoderHandle = h
	proc, e := syscall.GetProcAddress(syscall.Handle(h), "OodleLZ_Decompress")
	if e != nil {
		return e
	}
	decoderProc = proc
	if silent, e := syscall.GetProcAddress(syscall.Handle(h), "OodleCore_Plugins_SetPrintf"); e == nil {
		syscall.SyscallN(silent, 0)
	}
	return nil
}
func decodeOodle(data []byte, n int) ([]byte, error) {
	if len(data) == 0 || n <= 0 || n > 128<<20 {
		return nil, errPak
	}
	if !decoderAttempted {
		decoderAttempted = true
		decoderInitError = initDecoder()
	}
	if decoderInitError != nil {
		return nil, decoderInitError
	}
	if decoderProc == 0 {
		return nil, errors.New("Oodle: decoder unavailable")
	}
	out := make([]byte, n)
	got, _, _ := syscall.SyscallN(decoderProc, uintptr(unsafe.Pointer(&data[0])), uintptr(len(data)), uintptr(unsafe.Pointer(&out[0])), uintptr(n), 1, 0, 0, 0, 0, 0, 0, 0, 0, 3)
	runtime.KeepAlive(data)
	runtime.KeepAlive(out)
	if got != uintptr(n) {
		return nil, fmt.Errorf("Oodle: неверный размер %d", got)
	}
	return out, nil
}
