package main

import (
	"archive/zip"
	"bytes"
	"crypto/sha1"
	"crypto/sha256"
	"encoding/binary"
	"encoding/xml"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"
)

var atlasNames = []string{"all_sma", "all_nor", "all_big", "all_4k"}

const modName = "pakchunk109-PCM26NITOKINRussianFlag_P.pak"
const prefix = "pcm/content/gui/"

var le = binary.LittleEndian

func hashBytes(b []byte) string { return fmt.Sprintf("%x", sha256.Sum256(b)) }
func rootPath(s string) (string, error) {
	p, e := filepath.Abs(strings.Trim(strings.TrimSpace(s), `"`))
	if e != nil {
		return "", e
	}
	for _, d := range []string{"Engine", "PCM/Content/Paks", "PCM/Binaries/Win64"} {
		st, e := os.Stat(filepath.Join(p, filepath.FromSlash(d)))
		if e != nil || !st.IsDir() {
			return "", errors.New("Выберите корневую папку игры (PCM и Engine).")
		}
	}
	return p, nil
}
func pakDir(root string) string { return filepath.Join(root, "PCM", "Content", "Paks") }

type Sprite struct {
	Name string `xml:"name,attr"`
	X    int    `xml:"x,attr"`
	Y    int    `xml:"y,attr"`
	W    int    `xml:"width,attr"`
	H    int    `xml:"height,attr"`
}
type Atlas struct {
	XMLName xml.Name `xml:"TextureAtlas"`
	Image   string   `xml:"imagePath,attr"`
	W       int      `xml:"imageWidth,attr"`
	H       int      `xml:"imageHeight,attr"`
	Sprites []Sprite `xml:"SubTexture"`
}

// PCM26 country sprites use exact English country names, distinct from
// the larger flag-* language icons. Never match neutral or other countries.
func isRussia(s Sprite) bool { return s.Name == "Russia" }

func validRect(s Sprite, w, h int) bool {
	return s.X >= 0 && s.Y >= 0 && s.W > 0 && s.H > 0 && s.W <= w && s.H <= h && s.X <= w-s.W && s.Y <= h-s.H
}
func same(a, b Sprite) bool { return a.X == b.X && a.Y == b.Y && a.W == b.W && a.H == b.H }
func overlap(a, b Sprite) bool {
	return a.X < b.X+b.W && b.X < a.X+a.W && a.Y < b.Y+b.H && b.Y < a.Y+a.H
}
func targetRects(a Atlas) ([]Sprite, error) {
	if a.W < 1 || a.H < 1 || a.W > 8192 || a.H > 8192 || len(a.Sprites) < 1 {
		return nil, errors.New("неизвестная структура XML")
	}
	var out []Sprite
	for _, s := range a.Sprites {
		if !isRussia(s) {
			continue
		}
		if !validRect(s, a.W, a.H) || s.W < 6 || s.H < 3 || s.W > 4*s.H || s.H > 2*s.W {
			return nil, fmt.Errorf("некорректная область %s", s.Name)
		}
		dupe := false
		for _, p := range out {
			if same(s, p) {
				dupe = true
			} else if overlap(s, p) {
				return nil, errors.New("перекрывающиеся области России")
			}
		}
		if !dupe {
			out = append(out, s)
		}
	}
	if len(out) == 0 {
		return nil, errors.New("отдельный российский флаг не найден в XML")
	}
	if len(out) != 1 || out[0].W != 22 || out[0].H != 16 {
		return nil, errors.New("неподдерживаемая геометрия национального флага Russia")
	}
	for _, countryName := range []string{"France", "Germany", "Italy"} {
		count := 0
		for _, s := range a.Sprites {
			if s.Name == countryName && validRect(s, a.W, a.H) && s.W == out[0].W && s.H == out[0].H {
				count++
			}
		}
		if count != 1 {
			return nil, fmt.Errorf("не подтверждено семейство национальных флагов: %s", countryName)
		}
	}
	for _, p := range out {
		for _, s := range a.Sprites {
			if validRect(s, a.W, a.H) && overlap(p, s) && !(same(p, s) && isRussia(s)) {
				return nil, fmt.Errorf("область %s пересекает %s", p.Name, s.Name)
			}
		}
	}
	return out, nil
}

// PCM26's cooked UI texture layout, confirmed on original game-derived language/font assets.
// Accept only a single inline BGRA8 mip with exact dimensions, metadata, length and trailer.
func pixelOffset(uasset, uexp []byte, w, h int) (int, error) {
	if w <= 0 || h <= 0 || w > 8192 || h > 8192 || len(uasset) < 4 || !bytes.Equal(uasset[:4], []byte{0xc1, 0x83, 0x2a, 0x9e}) || !bytes.Contains(uasset, []byte("PF_B8G8R8A8\x00")) || !bytes.Contains(uasset, []byte("Texture2D\x00")) {
		return 0, errors.New("текстура не подтверждена как BGRA8 Texture2D")
	}
	n := w * h * 4
	off := len(uexp) - n - 28
	if off < 40 || off > 65536 {
		return 0, errors.New("неподдерживаемая структура mip")
	}
	hdr := uexp[off-40 : off]
	if le.Uint32(hdr) != uint32(w) || le.Uint32(hdr[4:]) != uint32(h) || le.Uint32(hdr[8:]) != 1 || le.Uint32(hdr[12:]) != 12 || string(hdr[16:28]) != "PF_B8G8R8A8\x00" || le.Uint32(hdr[28:]) != 0 || le.Uint32(hdr[32:]) != 1 || le.Uint32(hdr[36:]) != 0 {
		return 0, errors.New("метаданные mip не совпали")
	}
	tail := uexp[off+n:]
	if le.Uint32(tail) != uint32(w) || le.Uint32(tail[4:]) != uint32(h) || le.Uint32(tail[8:]) != 1 || !bytes.Equal(tail[24:], []byte{0xc1, 0x83, 0x2a, 0x9e}) {
		return 0, errors.New("не совпал хвост Texture2D")
	}
	return off, nil
}
func patchAtlas(name string, assets map[string][]byte) ([]byte, int, error) {
	for _, ext := range []string{".xml", ".uasset", ".uexp"} {
		if len(assets[prefix+name+ext]) == 0 {
			return nil, 0, fmt.Errorf("ресурс %s%s не прочитан", name, ext)
		}
	}
	var a Atlas
	if err := xml.Unmarshal(assets[prefix+name+".xml"], &a); err != nil {
		return nil, 0, err
	}
	rs, e := targetRects(a)
	if e != nil {
		return nil, 0, e
	}
	if len(assets[prefix+name+".ubulk"]) > 0 {
		return nil, 0, errors.New("внешний mip не поддерживается")
	}
	orig := assets[prefix+name+".uexp"]
	off, e := pixelOffset(assets[prefix+name+".uasset"], orig, a.W, a.H)
	if e != nil {
		return nil, 0, e
	}
	out := append([]byte(nil), orig...)
	for _, r := range rs {
		opaque, white := 0, 0
		for y := 0; y < r.H; y++ {
			for x := 0; x < r.W; x++ {
				i := off + ((r.Y+y)*a.W+r.X+x)*4
				b, g, red, alpha := orig[i], orig[i+1], orig[i+2], orig[i+3]
				if alpha != 255 {
					continue
				}
				opaque++
				if b == 255 && g == 255 && red == 255 {
					white++
				}
			}
		}
		if opaque != r.W*r.H || white != opaque {
			return nil, 0, fmt.Errorf("%s: исходная область не белая (или уже изменена)", r.Name)
		}
		for y := 0; y < r.H; y++ {
			rgb := [3]int{255, 255, 255}
			if y >= (2*r.H+1)/3 {
				rgb = [3]int{213, 43, 30}
			} else if y >= (r.H+1)/3 {
				rgb = [3]int{0, 57, 166}
			}
			for x := 0; x < r.W; x++ {
				i := off + ((r.Y+y)*a.W+r.X+x)*4
				if orig[i+3] == 0 {
					continue
				}
				shade := (int(orig[i]) + int(orig[i+1]) + int(orig[i+2])) / 3
				out[i] = byte(rgb[2] * shade / 255)
				out[i+1] = byte(rgb[1] * shade / 255)
				out[i+2] = byte(rgb[0] * shade / 255)
			}
		}
	}
	return out, len(rs), nil
}
func abs(x int) int {
	if x < 0 {
		return -x
	}
	return x
}
func writeU32(b *bytes.Buffer, n uint32) { binary.Write(b, le, n) }
func writeU64(b *bytes.Buffer, n uint64) { binary.Write(b, le, n) }
func fstr(b *bytes.Buffer, s string)     { writeU32(b, uint32(len(s)+1)); b.WriteString(s); b.WriteByte(0) }
func buildPak(assets map[string][]byte) []byte {
	var body, idx bytes.Buffer
	fstr(&idx, "../../../")
	writeU32(&idx, uint32(len(assets)))
	var names []string
	for n := range assets {
		names = append(names, n)
	}
	sort.Strings(names)
	for _, n := range names {
		d := assets[n]
		var hdr bytes.Buffer
		writeU64(&hdr, 0)
		writeU64(&hdr, uint64(len(d)))
		writeU64(&hdr, uint64(len(d)))
		writeU32(&hdr, 0)
		h := sha1.Sum(d)
		hdr.Write(h[:])
		hdr.Write(make([]byte, 5))
		fstr(&idx, n)
		writeU64(&idx, uint64(body.Len()))
		idx.Write(hdr.Bytes()[8:])
		body.Write(hdr.Bytes())
		body.Write(d)
	}
	footer := make([]byte, 221)
	le.PutUint32(footer[17:], 0x5a6f12e1)
	le.PutUint32(footer[21:], 8)
	le.PutUint64(footer[25:], uint64(body.Len()))
	le.PutUint64(footer[33:], uint64(idx.Len()))
	h := sha1.Sum(idx.Bytes())
	copy(footer[41:], h[:])
	for i, s := range []string{"Zlib", "Gzip", "Oodle"} {
		copy(footer[61+i*32:], s)
	}
	body.Write(idx.Bytes())
	body.Write(footer)
	return body.Bytes()
}
func readSources(root string, log func(string)) (map[string][]byte, []string, error) {
	assets := map[string][]byte{}
	var issues []string
	files, e := os.ReadDir(pakDir(root))
	if e != nil {
		return assets, issues, e
	}
	for _, f := range files {
		if f.IsDir() || !strings.HasSuffix(strings.ToLower(f.Name()), ".pak") || strings.EqualFold(f.Name(), modName) {
			continue
		}
		if f.Type()&os.ModeSymlink != 0 {
			issues = append(issues, "Ссылка: "+f.Name())
			continue
		}
		log("Чтение " + f.Name())
		a, e := readPakAssets(filepath.Join(pakDir(root), f.Name()))
		if e != nil {
			issues = append(issues, f.Name()+": "+e.Error())
		}
		for k, v := range a {
			if prev, ok := assets[k]; ok && !bytes.Equal(prev, v) {
				issues = append(issues, "Конфликт PAK: "+k)
				continue
			}
			assets[k] = v
		}
	}
	for _, n := range atlasNames {
		for _, ext := range []string{".xml", ".uasset", ".uexp", ".ubulk"} {
			k := prefix + n + ext
			if _, e := os.Lstat(filepath.Join(root, filepath.FromSlash("PCM/Content/Gui/"+n+ext))); e == nil {
				issues = append(issues, "Внешний ресурс: "+k)
			}
		}
	}
	return assets, issues, nil
}
func diagnostic(root string, assets map[string][]byte, issues []string) (string, error) {
	base, e := os.UserHomeDir()
	if e != nil {
		return "", e
	}
	dir := filepath.Join(base, "PCM26_FlagFix_Reports")
	if e = os.MkdirAll(dir, 0700); e != nil {
		return "", e
	}
	f, e := os.CreateTemp(dir, "FlagFix_*.zip")
	if e != nil {
		return "", e
	}
	z := zip.NewWriter(f)
	var report strings.Builder
	fmt.Fprintf(&report, "PCM 26 Flag Fix v1.0.2\n%s\nRoot: %s\n", time.Now().Format(time.RFC3339), root)
	for _, s := range issues {
		fmt.Fprintln(&report, s)
	}
	var names []string
	for k := range assets {
		names = append(names, k)
	}
	sort.Strings(names)
	for _, k := range names {
		d := assets[k]
		fmt.Fprintf(&report, "%s %d SHA256 %s\n", k, len(d), hashBytes(d))
		w, e := z.Create(k)
		if e != nil {
			z.Close()
			f.Close()
			os.Remove(f.Name())
			return "", e
		}
		if _, e = w.Write(d); e != nil {
			z.Close()
			f.Close()
			os.Remove(f.Name())
			return "", e
		}
	}
	w, e := z.Create("REPORT.txt")
	if e == nil {
		_, e = io.WriteString(w, report.String())
	}
	if x := z.Close(); e == nil {
		e = x
	}
	if x := f.Close(); e == nil {
		e = x
	}
	if e != nil {
		os.Remove(f.Name())
		return "", e
	}
	return f.Name(), nil
}
func install(root string, log func(string)) (string, error) {
	if e := processGuard(); e != nil {
		return "", e
	}
	setDecoderRoot(root)
	defer setDecoderRoot("")
	assets, issues, e := readSources(root, log)
	if e != nil {
		return "", e
	}
	out := map[string][]byte{}
	for _, name := range atlasNames {
		log("Проверка " + name)
		d, n, e := patchAtlas(name, assets)
		if e != nil {
			issues = append(issues, name+": "+e.Error())
			continue
		}
		out["PCM/Content/Gui/"+name+".uexp"] = d
		out["PCM/Content/Gui/"+name+".uasset"] = assets[prefix+name+".uasset"]
		log(fmt.Sprintf("%s: %d область(и)", name, n))
	}
	if len(issues) > 0 || len(out) != 8 {
		p, e := diagnostic(root, assets, issues)
		if e != nil {
			return "", fmt.Errorf("Патч не применён; отчёт не записан: %w", e)
		}
		for _, issue := range issues {
			if strings.Contains(issue, "Oodle 2.9.10 не найден") {
				return p, errors.New("Не найден декодер Oodle. Игра не изменена.")
			}
		}
		return p, errors.New("Совместимость не подтверждена. Игровые файлы не изменены.")
	}
	if e := processGuard(); e != nil {
		return "", e
	}
	target := filepath.Join(pakDir(root), modName)
	if _, e := os.Lstat(target); !os.IsNotExist(e) {
		return "", errors.New("PAK уже существует. Сначала удалите предыдущий патч.")
	}
	data := buildPak(out)
	f, e := os.CreateTemp(pakDir(root), ".nitokin-*.tmp")
	if e != nil {
		return "", e
	}
	tmp := f.Name()
	defer os.Remove(tmp)
	if _, e = f.Write(data); e == nil {
		e = f.Sync()
	}
	ce := f.Close()
	if e == nil {
		e = ce
	}
	if e != nil {
		return "", e
	}
	verify, e := readPakAssets(tmp)
	if e != nil || len(verify) != 8 {
		return "", errors.New("Проверка созданного PAK не пройдена")
	}
	for k, v := range out {
		if !bytes.Equal(v, verify[strings.ToLower(k)]) {
			return "", errors.New("Контроль PAK не пройден")
		}
	}
	if e = processGuard(); e != nil {
		return "", e
	}
	marker := target + ".sha256"
	mf, e := os.OpenFile(marker, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if e != nil {
		return "", fmt.Errorf("Не удалось создать контрольную запись: %w", e)
	}
	_, e = io.WriteString(mf, hashBytes(data)+"\n")
	if e == nil {
		e = mf.Sync()
	}
	if ce := mf.Close(); e == nil {
		e = ce
	}
	if e != nil {
		os.Remove(marker)
		return "", e
	}
	if e = os.Link(tmp, target); e != nil {
		os.Remove(marker)
		return "", fmt.Errorf("Не удалось установить отдельный PAK: %w", e)
	}
	return target, nil
}
func uninstall(root string) error {
	if e := processGuard(); e != nil {
		return e
	}
	p := filepath.Join(pakDir(root), modName)
	if st, e := os.Lstat(p); e != nil || !st.Mode().IsRegular() {
		return errors.New("Патч не найден или путь небезопасен")
	}
	marker := p + ".sha256"
	st, e := os.Lstat(marker)
	if e != nil || !st.Mode().IsRegular() || st.Size() != 65 {
		return errors.New("Контрольная запись отсутствует: удаление отменено")
	}
	want, e := os.ReadFile(marker)
	if e != nil {
		return e
	}
	f, e := os.Open(p)
	if e != nil {
		return e
	}
	h := sha256.New()
	_, e = io.Copy(h, f)
	f.Close()
	if e != nil {
		return e
	}
	if strings.TrimSpace(string(want)) != fmt.Sprintf("%x", h.Sum(nil)) {
		return errors.New("PAK изменён после установки: удаление отменено")
	}
	a, e := readPakAssets(p)
	if e != nil || len(a) != 8 {
		return errors.New("Файл не распознан: удаление отменено")
	}
	for _, n := range atlasNames {
		for _, ext := range []string{".uasset", ".uexp"} {
			if len(a[prefix+n+ext]) == 0 {
				return errors.New("Неверный состав PAK")
			}
		}
	}
	if e = os.Remove(p); e != nil {
		return e
	}
	return os.Remove(marker)
}
