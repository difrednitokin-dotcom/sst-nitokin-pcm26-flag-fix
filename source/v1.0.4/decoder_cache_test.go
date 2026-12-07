package main

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"
)

func TestCacheVerifiedDecoder(t *testing.T) {
	dir := t.TempDir()
	b := []byte("sample decoder bytes, not a DLL")
	h := hashBytes(b)
	if e := cacheVerifiedDecoder(dir, b, h); e != nil {
		t.Fatal(e)
	}
	p := filepath.Join(dir, "oo2core_9_win64.dll")
	got, e := os.ReadFile(p)
	if e != nil || !bytes.Equal(got, b) {
		t.Fatal("cache mismatch")
	}
	if e := cacheVerifiedDecoder(dir, []byte("invalid"), h); e == nil {
		t.Fatal("invalid hash accepted")
	}
	got, e = os.ReadFile(p)
	if e != nil || !bytes.Equal(got, b) {
		t.Fatal("valid cache overwritten")
	}
	if e := cacheVerifiedDecoder(dir, b, h); e != nil {
		t.Fatal(e)
	}
}
