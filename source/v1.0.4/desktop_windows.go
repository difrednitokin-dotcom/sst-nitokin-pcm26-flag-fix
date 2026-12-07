package main

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"debug/pe"
	"embed"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"io/fs"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"sync/atomic"
	"syscall"
	"time"
	"unsafe"
)

//go:embed web
var webAssets embed.FS

type settings struct {
	Path     string `json:"path"`
	Theme    string `json:"theme"`
	Language string `json:"language"`
	X        int32  `json:"x"`
	Y        int32  `json:"y"`
	Position bool   `json:"position"`
	Width    int    `json:"width"`
	Height   int    `json:"height"`
}
type candidate struct{ path, source, build string }

var fieldRE = regexp.MustCompile(`(?i)"([^"\r\n]+)"\s*"([^"\r\n]*)"`)

func acfFields(s string) map[string]string {
	m := map[string]string{}
	for _, p := range fieldRE.FindAllStringSubmatch(s, -1) {
		m[strings.ToLower(p[1])] = strings.ReplaceAll(p[2], `\\`, `\`)
	}
	return m
}
func ps(script string, extra ...string) ([]byte, error) {
	exe := filepath.Join(os.Getenv("SystemRoot"), "System32", "WindowsPowerShell", "v1.0", "powershell.exe")
	cmd := exec.Command(exe, "-NoProfile", "-NonInteractive", "-STA", "-Command", "[Console]::OutputEncoding=[Text.Encoding]::UTF8; "+script)
	cmd.Env = append(os.Environ(), extra...)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	return cmd.Output()
}
func discovery() []candidate {
	var result []candidate
	var libs []string
	for _, b := range []string{os.Getenv("ProgramFiles(x86)"), os.Getenv("ProgramFiles")} {
		if b != "" {
			libs = append(libs, filepath.Join(b, "Steam"))
		}
	}
	b, _ := ps(`$ErrorActionPreference='SilentlyContinue'; $s=(Get-ItemProperty 'HKCU:\Software\Valve\Steam').SteamPath;if($s){'STEAM|'+$s}; $s=(Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\Valve\Steam').InstallPath;if($s){'STEAM|'+$s}; Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*','HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*' | Where-Object { $_.DisplayName -match 'Pro Cycling Manager (2026|26)' -and $_.InstallLocation } | ForEach-Object {'GAME|'+$_.InstallLocation}`)
	for _, line := range strings.Split(string(b), "\n") {
		line = strings.TrimSpace(line)
		if strings.HasPrefix(line, "STEAM|") {
			libs = append(libs, line[6:])
		}
		if strings.HasPrefix(line, "GAME|") {
			result = append(result, candidate{line[5:], "windows_registry", ""})
		}
	}
	for _, lib := range append([]string(nil), libs...) {
		if data, e := os.ReadFile(filepath.Join(lib, "steamapps", "libraryfolders.vdf")); e == nil {
			for _, p := range fieldRE.FindAllStringSubmatch(string(data), -1) {
				if strings.EqualFold(p[1], "path") {
					libs = append(libs, strings.ReplaceAll(p[2], `\\`, `\`))
				}
			}
		}
	}
	seen := map[string]bool{}
	for _, lib := range libs {
		lib = filepath.Clean(lib)
		if seen[strings.ToLower(lib)] {
			continue
		}
		seen[strings.ToLower(lib)] = true
		apps := filepath.Join(lib, "steamapps")
		files, _ := filepath.Glob(filepath.Join(apps, "appmanifest_*.acf"))
		for _, f := range files {
			data, e := os.ReadFile(f)
			if e != nil {
				continue
			}
			v := acfFields(string(data))
			n := strings.ToLower(v["name"] + " " + v["installdir"])
			if !strings.Contains(n, "pro cycling manager") || !(strings.Contains(n, "2026") || strings.Contains(n, "26")) || v["installdir"] == "" {
				continue
			}
			result = append(result, candidate{filepath.Join(apps, "common", v["installdir"]), "steam_library", v["buildid"]})
		}
		for _, name := range []string{"Pro Cycling Manager 2026", "Pro Cycling Manager 26"} {
			result = append(result, candidate{filepath.Join(apps, "common", name), "standard_path", ""})
		}
	}
	drives := uint32(k("GetLogicalDrives"))
	for i := 0; i < 26; i++ {
		if drives&(1<<i) == 0 {
			continue
		}
		drive := fmt.Sprintf("%c:\\", 'A'+i)
		if k("GetDriveTypeW", uintptr(unsafe.Pointer(wide(drive)))) != 3 {
			continue
		}
		for _, sub := range []string{"Games", "Game", "SteamLibrary\\steamapps\\common", "Program Files", "Program Files (x86)"} {
			base := filepath.Join(drive, sub)
			entries, _ := os.ReadDir(base)
			for _, entry := range entries {
				n := strings.ToLower(strings.NewReplacer(".", " ", "_", " ", "-", " ").Replace(entry.Name()))
				if entry.IsDir() && strings.Contains(n, "pro cycling manager") && (strings.Contains(n, "2026") || strings.Contains(n, "26")) {
					result = append(result, candidate{filepath.Join(base, entry.Name()), "standard_path", ""})
				}
			}
		}
	}
	return result
}
func gameExe(root string) string {
	for _, p := range []string{"PCM.exe", "PCM26.exe", "PCM/Binaries/Win64/PCM-Win64-Shipping.exe", "PCM/Binaries/Win64/PCM.exe", "PCM/Binaries/Win64/PCM-Win64-Test.exe"} {
		f := filepath.Join(root, filepath.FromSlash(p))
		if st, e := os.Stat(f); e == nil && st.Mode().IsRegular() {
			return f
		}
	}
	return ""
}
func fileVersion(path string) string {
	dll := syscall.NewLazyDLL("version.dll")
	p := wide(path)
	n, _, _ := dll.NewProc("GetFileVersionInfoSizeW").Call(uintptr(unsafe.Pointer(p)), 0)
	if n == 0 || n > 16<<20 {
		return ""
	}
	b := make([]byte, n)
	ok, _, _ := dll.NewProc("GetFileVersionInfoW").Call(uintptr(unsafe.Pointer(p)), 0, n, uintptr(unsafe.Pointer(&b[0])))
	if ok == 0 {
		return ""
	}
	var v uintptr
	var size uint32
	ok, _, _ = dll.NewProc("VerQueryValueW").Call(uintptr(unsafe.Pointer(&b[0])), uintptr(unsafe.Pointer(wide(`\`))), uintptr(unsafe.Pointer(&v)), uintptr(unsafe.Pointer(&size)))
	if ok == 0 || size < 52 || v == 0 {
		return ""
	}
	a := (*[13]uint32)(unsafe.Pointer(v))
	if a[0] != 0xFEEF04BD {
		return ""
	}
	if a[2] == 0 && a[3] == 0 {
		return ""
	}
	return fmt.Sprintf("%d.%d.%d.%d", a[2]>>16, a[2]&65535, a[3]>>16, a[3]&65535)
}
func emptyInspection() map[string]any {
	return map[string]any{"found": false, "environment": "windows", "gamePath": "", "distribution": "unknown", "detectionSource": "none", "exeVerified": false, "gameVersion": nil, "buildId": nil, "gameRunning": false, "compatibility": "needs_folder", "compatibilityTone": "yellow", "compatibilityReasonCode": "no_folder", "patchState": "needs_folder", "patchTone": "yellow", "targetRelativePath": nil, "originalSha256": nil, "currentSha256": nil, "backupSha256": nil, "canInstall": false, "canUninstall": false, "diagnostics": []string{}}
}
func inspectGame(c candidate, known []candidate) map[string]any {
	r := emptyInspection()
	if strings.TrimSpace(c.path) == "" {
		return r
	}
	r["gamePath"] = c.path
	r["detectionSource"] = c.source
	root, e := rootPath(c.path)
	if e != nil {
		r["compatibility"] = "incompatible"
		r["compatibilityTone"] = "red"
		r["compatibilityReasonCode"] = "missing_patch_resource"
		r["diagnostics"] = []string{e.Error()}
		return r
	}
	r["gamePath"] = root
	r["found"] = true
	r["distribution"] = "standalone"
	for _, x := range known {
		if x.source == "steam_library" && strings.EqualFold(filepath.Clean(x.path), root) {
			r["distribution"] = "steam"
			if x.build != "" {
				r["buildId"] = x.build
			}
			break
		}
	}
	exe := gameExe(root)
	logs := []string{"Root: " + root, "Patch engine: verified PAK atlas algorithm v0.1.3"}
	if exe != "" {
		logs = append(logs, "EXE: "+exe)
		if f, e := pe.Open(exe); e == nil {
			f.Close()
			r["exeVerified"] = true
			v := fileVersion(exe)
			if !isPCMVersion(v) {
				for _, n := range []string{"PCM.exe", "PCM/Binaries/Win64/PCM-Win64-Shipping.exe"} {
					other := filepath.Join(root, filepath.FromSlash(n))
					if other != exe {
						if alt := fileVersion(other); isPCMVersion(alt) {
							v = alt
							break
						}
					}
				}
			}
			if isPCMVersion(v) {
				r["gameVersion"] = v
				logs = append(logs, "Game version source: PE version resource")
			} else if guess := folderGameVersion(root); guess != "" {
				r["gameVersion"] = guess + "*"
				logs = append(logs, "* Version inferred from installation folder; not verified. PE resource: "+v)
			} else {
				logs = append(logs, "Game version unknown; PE resource (not confirmed as game version): "+v)
			}
		}
	}
	paks, _ := filepath.Glob(filepath.Join(pakDir(root), "pakchunk*.pak"))
	r["compatibility"] = "compatible"
	r["compatibilityTone"] = "yellow"
	r["compatibilityReasonCode"] = "ok"
	logs = append(logs, "Full atlas compatibility is checked before installation; no original files are changed.")
	if exe == "" || r["exeVerified"] != true || len(paks) == 0 {
		r["compatibility"] = "incompatible"
		r["compatibilityTone"] = "red"
		if exe == "" {
			r["compatibilityReasonCode"] = "missing_exe"
		} else if r["exeVerified"] != true {
			r["compatibilityReasonCode"] = "invalid_pe"
		} else {
			r["compatibilityReasonCode"] = "missing_patch_resource"
		}
	}
	target := filepath.Join(pakDir(root), modName)
	r["targetRelativePath"] = "PCM/Content/Paks/" + modName
	r["patchState"] = "not_installed"
	r["patchTone"] = "yellow"
	_, peErr := os.Lstat(target)
	_, meErr := os.Lstat(target + ".sha256")
	if !os.IsNotExist(peErr) || !os.IsNotExist(meErr) {
		r["patchState"] = "incompatible"
		r["patchTone"] = "red"
		r["compatibilityReasonCode"] = "hash_mismatch"
		r["compatibilityTone"] = "red"
		r["compatibility"] = "incompatible"
		if st, e := os.Lstat(target); e == nil && st.Mode().IsRegular() {
			if mst, e := os.Lstat(target + ".sha256"); e == nil && mst.Mode().IsRegular() && mst.Size() == 65 {
				marker, _ := os.ReadFile(target + ".sha256")
				if f, e := os.Open(target); e == nil {
					h := sha256.New()
					_, e = io.Copy(h, f)
					f.Close()
					if e == nil {
						actual := fmt.Sprintf("%x", h.Sum(nil))
						r["currentSha256"] = actual
						if actual == strings.TrimSpace(string(marker)) && validInstalledPak(target) {
							r["patchState"] = "installed"
							r["patchTone"] = "green"
							if exe != "" && r["exeVerified"] == true && len(paks) > 0 {
								r["compatibility"] = "compatible"
								r["compatibilityTone"] = "green"
								r["compatibilityReasonCode"] = "ok"
							}
							r["canUninstall"] = true
						}
					}
				}
			}
		}
	}
	if e := processGuard(); e != nil {
		r["gameRunning"] = true
		r["compatibility"] = "game_running"
		r["compatibilityTone"] = "yellow"
		r["compatibilityReasonCode"] = "game_running"
		r["canUninstall"] = false
		logs = append(logs, e.Error())
	}
	r["canInstall"] = r["compatibility"] == "compatible" && r["patchState"] == "not_installed"
	r["diagnostics"] = logs
	return r
}

func validInstalledPak(path string) bool {
	a, e := readPakAssets(path)
	if e != nil || len(a) != 8 {
		return false
	}
	for _, n := range atlasNames {
		for _, x := range []string{".uasset", ".uexp"} {
			if len(a[prefix+n+x]) == 0 {
				return false
			}
		}
	}
	return true
}

func desktop() error {
	configureDPI()
	dataDir := decoderCacheDir()
	if dataDir == "" {
		return fmt.Errorf("LOCALAPPDATA недоступна")
	}
	if e := os.MkdirAll(dataDir, 0700); e != nil {
		return e
	}
	logPath := filepath.Join(dataDir, "startup.log")
	if f, err := os.OpenFile(logPath, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0600); err == nil {
		defer f.Close()
		log.SetOutput(f)
	}
	log.Print("Flag Fix v1.0.4 startup; native Win32 + embedded WebView2")
	pref := filepath.Join(dataDir, "desktop-settings.json")
	s := settings{Theme: "dark"}
	if b, e := os.ReadFile(pref); e == nil {
		json.Unmarshal(b, &s)
	} else if b, e := os.ReadFile(filepath.Join(dataDir, "settings.json")); e == nil {
		var old struct {
			Path string `json:"path"`
			Dark bool   `json:"dark"`
		}
		if json.Unmarshal([]byte(strings.TrimPrefix(string(b), "\ufeff")), &old) == nil {
			s.Path = old.Path
			if !old.Dark {
				s.Theme = "light"
			}
		}
	}
	tokenBytes := make([]byte, 24)
	if _, e := rand.Read(tokenBytes); e != nil {
		return e
	}
	token := hex.EncodeToString(tokenBytes)
	windowTitle = "SST Ξ NITOKIN — PCM 26 Russian Flag Fix"
	listener, e := net.Listen("tcp4", "127.0.0.1:0")
	if e != nil {
		return e
	}
	host := listener.Addr().String()
	origin := "http://" + host
	prefix := "/" + token + "/"
	assets, _ := fs.Sub(webAssets, "web")
	static := http.StripPrefix(prefix, http.FileServer(http.FS(assets)))
	var mu sync.Mutex
	var busy atomic.Bool
	var known []candidate
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != host || !strings.HasPrefix(r.URL.Path, prefix) {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'")
		route := strings.TrimPrefix(r.URL.Path, prefix)
		if !strings.HasPrefix(route, "api/") {
			if r.Method != "GET" {
				http.Error(w, "Method", 405)
				return
			}
			if route == "" || route == "index.html" {
				b, err := fs.ReadFile(assets, "index.html")
				if err != nil {
					http.Error(w, "Missing interface", 500)
					return
				}
				w.Header().Set("Content-Type", "text/html; charset=utf-8")
				io.WriteString(w, strings.Replace(string(b), "<title>SST Ξ NITOKIN — PCM 26 Russian Flag Fix</title>", "<title>"+windowTitle+"</title>", 1))
				return
			}
			static.ServeHTTP(w, r)
			return
		}
		if r.Method != "POST" || r.Header.Get("X-FlagFix-Session") != token || r.Header.Get("Origin") != origin || !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
			http.Error(w, "Forbidden", 403)
			return
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		send := func(v any) { json.NewEncoder(w).Encode(v) }
		var req settings
		if e := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16384)).Decode(&req); e != nil {
			http.Error(w, "Invalid request", 400)
			return
		}
		hostConnected.Store(true)
		action := strings.TrimPrefix(route, "api/")
		switch action {
		case "heartbeat":
			if mu.TryLock() {
				if h := appWindow(); h != 0 {
					var rc [4]int32
					u := syscall.NewLazyDLL("user32.dll")
					if iconic, _, _ := u.NewProc("IsIconic").Call(h); iconic == 0 {
						if ok, _, _ := u.NewProc("GetWindowRect").Call(h, uintptr(unsafe.Pointer(&rc[0]))); ok != 0 && (!s.Position || s.X != rc[0] || s.Y != rc[1]) {
							s.X = rc[0]
							s.Y = rc[1]
							s.Position = true
							b, _ := json.Marshal(s)
							os.WriteFile(pref, b, 0600)
						}
					}
				}
				mu.Unlock()
			}
			send(map[string]bool{"ok": true})
			return
		case "fit":
			requestFit(req.Width, req.Height)
			send(map[string]bool{"ok": true})
			return
		case "open-link":
			if err := openAuthorLink(req.Path); err != nil {
				http.Error(w, "Link blocked", 400)
				return
			}
			send(map[string]bool{"ok": true})
			return
		case "minimize", "drag":
			windowAction(action)
			send(map[string]bool{"ok": true})
			return
		case "close":
			if busy.Load() {
				http.Error(w, "Busy", 409)
				return
			}
			send(map[string]bool{"ok": true})
			go func() {
				time.Sleep(250 * time.Millisecond)
				if appWindow() != 0 {
					windowAction("close")
				} /* server stays alive until window actually disappears */
			}()
			return
		}
		mu.Lock()
		defer mu.Unlock()
		switch action {
		case "settings":
			send(s)
		case "save":
			if req.Theme == "dark" || req.Theme == "light" {
				s.Theme = req.Theme
			}
			if req.Language == "ru" || req.Language == "en" {
				s.Language = req.Language
			}
			if p, e := rootPath(req.Path); req.Path != "" && e == nil {
				s.Path = p
			}
			if h := appWindow(); h != 0 {
				var rc [4]int32
				u := syscall.NewLazyDLL("user32.dll")
				if ok, _, _ := u.NewProc("IsIconic").Call(h); ok == 0 {
					if ok, _, _ := u.NewProc("GetWindowRect").Call(h, uintptr(unsafe.Pointer(&rc[0]))); ok != 0 {
						s.X = rc[0]
						s.Y = rc[1]
						s.Position = true
					}
				}
			}
			b, _ := json.Marshal(s)
			os.WriteFile(pref, b, 0600)
			send(map[string]bool{"ok": true})
		case "scan", "inspect":
			busy.Store(true)
			defer busy.Store(false)
			if action == "scan" || known == nil {
				known = discovery()
			}
			if action == "inspect" {
				send(inspectGame(candidate{req.Path, "manual_browse", ""}, known))
				return
			}
			for _, c := range append([]candidate{{req.Path, "saved_path", ""}, {s.Path, "saved_path", ""}}, known...) {
				if c.path != "" {
					if p, e := rootPath(c.path); e == nil && gameExe(p) != "" {
						send(inspectGame(c, known))
						return
					}
				}
			}
			send(emptyInspection())
		case "browse":
			busy.Store(true)
			defer busy.Store(false)
			out, e := ps(`Add-Type -AssemblyName System.Windows.Forms; $d=New-Object Windows.Forms.FolderBrowserDialog;$d.Description='Pro Cycling Manager 26';if(Test-Path -LiteralPath $env:SST_BROWSE_PATH){$d.SelectedPath=$env:SST_BROWSE_PATH};$d.ShowNewFolderButton=$false; if($d.ShowDialog() -eq 'OK'){[Console]::Write($d.SelectedPath)};$d.Dispose()`, "SST_BROWSE_PATH="+req.Path)
			if e != nil {
				http.Error(w, "Folder dialog failed", 500)
				return
			}
			send(map[string]string{"path": strings.TrimSpace(string(out))})
		case "install", "install-online", "remove":
			busy.Store(true)
			defer busy.Store(false)
			root, e := rootPath(req.Path)
			if req.Path == "" {
				e = fmt.Errorf("Choose game folder")
			}
			var report string
			if e == nil {
				initial := inspectGame(candidate{root, "manual_browse", ""}, known)
				if (action == "remove" && initial["canUninstall"] != true) || (action != "remove" && initial["canInstall"] != true) {
					e = fmt.Errorf("Operation blocked: %v", initial["compatibilityReasonCode"])
				}
			}
			if e == nil {
				if action == "remove" {
					e = uninstall(root)
				} else {
					allowDecoderDownload = action == "install-online"
					report, e = install(root, func(string) {})
				}
			}
			msg := ""
			if e != nil {
				msg = e.Error()
			}
			i := inspectGame(candidate{req.Path, "manual_browse", ""}, known)
			if e != nil {
				logs := i["diagnostics"].([]string)
				i["diagnostics"] = append(logs, msg, report)
			}
			send(map[string]any{"ok": e == nil, "message": msg, "report": report, "needsDecoder": strings.Contains(msg, "Не найден декодер Oodle"), "inspection": i})
		default:
			http.NotFound(w, r)
		}
	})
	srv := &http.Server{Handler: handler, ReadHeaderTimeout: 5 * time.Second, MaxHeaderBytes: 16384}
	go func() {
		err := srv.Serve(listener)
		if err != nil && err != http.ErrServerClosed {
			log.Print("HTTP server stopped: ", err)
		}
	}()
	defer func() {
		ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
		defer cancel()
		srv.Shutdown(ctx)
	}()
	if err := waitHTTPReady(origin + prefix); err != nil {
		return fmt.Errorf("Локальный интерфейс не запустился: %w. Журнал: %s", err, logPath)
	}
	log.Print("HTTP interface ready (loopback only)")
	// The native HWND owns the message loop and the embedded browser controller.
	// Closing it returns here and shuts down the private local HTTP server.
	if err := runNativeWindow(origin+prefix, filepath.Join(dataDir, "webview2-profile"), s, &busy); err != nil {
		log.Print(err)
		return fmt.Errorf("%w\nЖурнал: %s", err, logPath)
	}
	return nil
}
