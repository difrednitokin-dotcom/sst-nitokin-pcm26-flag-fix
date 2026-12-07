package main

import (
	"archive/zip"
	"bytes"
	"encoding/xml"
	"io"
	"os"
	"path/filepath"
	"testing"
)

func TestUserReport(t *testing.T) {
	p := os.Getenv("PCM_FLAG_REPORT")
	if p == "" {
		t.Skip("provide PCM_FLAG_REPORT to test extracted original assets")
	}
	z, e := zip.OpenReader(p)
	if e != nil {
		t.Fatal(e)
	}
	defer z.Close()
	a := map[string][]byte{}
	for _, f := range z.File {
		if f.Name == "REPORT.txt" {
			continue
		}
		r, e := f.Open()
		if e != nil {
			t.Fatal(e)
		}
		b, e := io.ReadAll(r)
		r.Close()
		if e != nil {
			t.Fatal(e)
		}
		a[f.Name] = b
	}
	for _, name := range atlasNames {
		var atlas Atlas
		if e := xml.Unmarshal(a[prefix+name+".xml"], &atlas); e != nil {
			t.Fatal(e)
		}
		rs, e := targetRects(atlas)
		if e != nil {
			t.Fatal(e)
		}
		r := rs[0]
		orig := a[prefix+name+".uexp"]
		out, n, e := patchAtlas(name, a)
		if e != nil || n != 1 {
			t.Fatalf("%s: %v", name, e)
		}
		off, e := pixelOffset(a[prefix+name+".uasset"], orig, atlas.W, atlas.H)
		if e != nil {
			t.Fatal(e)
		}
		expected := append([]byte(nil), orig...)
		for y := 0; y < 16; y++ {
			for x := 0; x < 22; x++ {
				i := off + ((r.Y+y)*atlas.W+r.X+x)*4
				if y >= 11 {
					copy(expected[i:i+4], []byte{30, 43, 213, 255})
				} else if y >= 5 {
					copy(expected[i:i+4], []byte{166, 57, 0, 255})
				}
			}
		}
		if !bytes.Equal(expected, out) {
			t.Fatal("unexpected changes " + name)
		}
		t.Logf("%s: Russia %d,%d 22x16, 242 pixels changed, all other bytes identical", name, r.X, r.Y)
	}
	root := t.TempDir()
	for _, d := range []string{"Engine", "PCM/Content/Paks", "PCM/Binaries/Win64"} {
		if e := os.MkdirAll(filepath.Join(root, d), 0755); e != nil {
			t.Fatal(e)
		}
	}
	base := filepath.Join(pakDir(root), "pakchunk1-Windows.pak")
	original := buildPak(a)
	want := hashBytes(original)
	if e := os.WriteFile(base, original, 0600); e != nil {
		t.Fatal(e)
	}
	original = nil
	dest, e := install(root, func(string) {})
	if e != nil {
		t.Fatal(e)
	}
	t.Logf("created PAK, verified eight entries: %s", filepath.Base(dest))
	if e := uninstall(root); e != nil {
		t.Fatal(e)
	}
	b, e := os.ReadFile(base)
	if e != nil || hashBytes(b) != want {
		t.Fatal("base archive changed")
	}
	t.Log("install and uninstall passed on reconstructed PAK using real user assets")
}
