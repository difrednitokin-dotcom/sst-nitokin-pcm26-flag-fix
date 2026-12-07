package main

import (
	"bytes"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func fixture(name string) map[string][]byte {
	w, h := 100, 50
	n := w * h * 4
	raw := make([]byte, 472+n+28)
	p := raw[432:472]
	le.PutUint32(p, uint32(w))
	le.PutUint32(p[4:], uint32(h))
	le.PutUint32(p[8:], 1)
	le.PutUint32(p[12:], 12)
	copy(p[16:], "PF_B8G8R8A8\x00")
	le.PutUint32(p[32:], 1)
	for i := 472; i < 472+n; i += 4 {
		copy(raw[i:], []byte{40, 90, 120, 255})
	}
	for y := 3; y < 19; y++ {
		for x := 2; x < 24; x++ {
			i := 472 + (y*w+x)*4
			copy(raw[i:], []byte{255, 255, 255, 255})
		}
	}
	p = raw[472+n:]
	le.PutUint32(p, uint32(w))
	le.PutUint32(p[4:], uint32(h))
	le.PutUint32(p[8:], 1)
	copy(p[24:], []byte{0xc1, 0x83, 0x2a, 0x9e})
	xml := `<TextureAtlas imagePath="Gui\all.png" imageWidth="100" imageHeight="50"><SubTexture name="Russia" x="2" y="3" width="22" height="16"/><SubTexture name="France" x="28" y="3" width="22" height="16"/><SubTexture name="Germany" x="2" y="23" width="22" height="16"/><SubTexture name="Italy" x="28" y="23" width="22" height="16"/></TextureAtlas>`
	return map[string][]byte{prefix + name + ".xml": []byte(xml), prefix + name + ".uasset": append([]byte{0xc1, 0x83, 0x2a, 0x9e}, []byte("PF_B8G8R8A8\x00Texture2D\x00")...), prefix + name + ".uexp": raw}
}
func TestPatch(t *testing.T) {
	a := fixture("all_nor")
	orig := a[prefix+"all_nor.uexp"]
	out, n, e := patchAtlas("all_nor", a)
	if e != nil || n != 1 {
		t.Fatalf("%d %v", n, e)
	}
	for y := 0; y < 50; y++ {
		for x := 0; x < 100; x++ {
			i := 472 + (y*100+x)*4
			want := orig[i : i+4]
			if x >= 2 && x < 24 && y >= 8 && y < 14 {
				want = []byte{166, 57, 0, 255}
			}
			if x >= 2 && x < 24 && y >= 14 && y < 19 {
				want = []byte{30, 43, 213, 255}
			}
			if !bytes.Equal(out[i:i+4], want) {
				t.Fatalf("pixel %d,%d", x, y)
			}
		}
	}
	if !bytes.Equal(out[:472], orig[:472]) || !bytes.Equal(out[len(out)-28:], orig[len(orig)-28:]) {
		t.Fatal("metadata changed")
	}
	a[prefix+"all_nor.uexp"] = out
	if _, _, e = patchAtlas("all_nor", a); e == nil {
		t.Fatal("nonwhite accepted")
	}
}
func TestFailClosed(t *testing.T) {
	for _, kind := range []string{"overlap", "noRussia", "format", "bulk", "dims"} {
		t.Run(kind, func(t *testing.T) {
			a := fixture("all_nor")
			key := prefix + "all_nor.xml"
			switch kind {
			case "overlap":
				a[key] = []byte(strings.ReplaceAll(string(a[key]), `x="28" y="3"`, `x="2" y="3"`))
			case "noRussia":
				a[key] = []byte(strings.ReplaceAll(string(a[key]), "Russia", "Neutral"))
			case "format":
				a[prefix+"all_nor.uexp"][448] = 0
			case "bulk":
				a[prefix+"all_nor.ubulk"] = []byte{1}
			case "dims":
				a[key] = []byte(strings.ReplaceAll(string(a[key]), `imageWidth="100"`, `imageWidth="99"`))
			}
			if _, _, e := patchAtlas("all_nor", a); e == nil {
				t.Fatal("unsafe input accepted")
			}
		})
	}
}
func TestPAKRoundtripAndInstall(t *testing.T) {
	root := t.TempDir()
	for _, d := range []string{"Engine", "PCM/Content/Paks", "PCM/Binaries/Win64"} {
		if e := os.MkdirAll(filepath.Join(root, d), 0755); e != nil {
			t.Fatal(e)
		}
	}
	a := map[string][]byte{}
	for _, name := range atlasNames {
		for k, v := range fixture(name) {
			a[k] = v
		}
	}
	base := filepath.Join(pakDir(root), "pakchunk0-Windows.pak")
	original := buildPak(a)
	if e := os.WriteFile(base, original, 0600); e != nil {
		t.Fatal(e)
	}
	b, e := readPakAssets(base)
	if e != nil || len(b) != 12 {
		t.Fatalf("read %d %v", len(b), e)
	}
	for k, v := range a {
		if !bytes.Equal(b[k], v) {
			t.Fatal(k)
		}
	}
	dest, e := install(root, func(string) {})
	if e != nil {
		t.Fatal(e)
	}
	if dest != filepath.Join(pakDir(root), modName) {
		t.Fatal(dest)
	}
	if _, e = install(root, func(string) {}); e == nil {
		t.Fatal("overwrite accepted")
	}
	if e = uninstall(root); e != nil {
		t.Fatal(e)
	}
	if _, e = os.Stat(dest); !os.IsNotExist(e) {
		t.Fatal("patch still present")
	}
	actual, e := os.ReadFile(base)
	if e != nil || !bytes.Equal(actual, original) {
		t.Fatal("original changed")
	}
}
func TestRealTextureStructure(t *testing.T) {
	for _, v := range []struct {
		name string
		w, h int
	}{{"img-flag-danish", 225, 150}, {"fonts_sma", 2048, 1024}} {
		t.Run(v.name, func(t *testing.T) {
			p := os.Getenv("PCM_TEXTURE_TEST_DIR")
			if p == "" {
				t.Skip("optional local fixtures")
			}
			u, e := os.ReadFile(filepath.Join(p, v.name+".uasset"))
			if e != nil {
				t.Fatal(e)
			}
			b, e := os.ReadFile(filepath.Join(p, v.name+".uexp"))
			if e != nil {
				t.Fatal(e)
			}
			off, e := pixelOffset(u, b, v.w, v.h)
			if e != nil || off != 472 {
				t.Fatal(fmt.Sprintf("offset=%d, error=%v", off, e))
			}
		})
	}
}
