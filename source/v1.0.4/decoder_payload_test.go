package main

import (
	"bytes"
	"encoding/binary"
	"testing"
)

func TestEmbeddedDecoder(t *testing.T) {
	b := append([]byte("MZ"), bytes.Repeat([]byte{22}, 2048)...)
	var s [8]byte
	binary.LittleEndian.PutUint64(s[:], uint64(len(b)))
	payload := append([]byte("host"), b...)
	payload = append(payload, s[:]...)
	payload = append(payload, []byte(decoderMagic)...)
	payload = append(payload, []byte("UI payload")...)
	d, e := embeddedDecoder(payload, hashBytes(b))
	if e != nil || !bytes.Equal(d, b) {
		t.Fatal(e)
	}
	if _, e = embeddedDecoder(payload, "wrong"); e == nil {
		t.Fatal("wrong digest accepted")
	}
}
