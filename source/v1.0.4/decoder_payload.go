package main

import (
	"bytes"
	"encoding/binary"
	"errors"
	"fmt"
	"os"
	"path/filepath"
)

const decoderSHA = "6f5d41a7892ea6b2db420f2458dad2f84a63901c9a93ce9497337b16c195f457"
const decoderMagic = "PCM26OODLELIB001"

// The full v1.7 setup appends the pinned Oodle DLL before its UI payload.
// Read only bytes with the expected hash; never execute the installer.
func embeddedDecoder(b []byte, expected string) ([]byte, error) {
	for end := len(b); end > 0; {
		i := bytes.LastIndex(b[:end], []byte(decoderMagic))
		if i < 0 {
			break
		}
		end = i
		if i < 8 {
			continue
		}
		n := binary.LittleEndian.Uint64(b[i-8 : i])
		if n < 1024 || n > 16<<20 || n > uint64(i-8) {
			continue
		}
		d := b[i-8-int(n) : i-8]
		if bytes.HasPrefix(d, []byte("MZ")) && hashBytes(d) == expected {
			return d, nil
		}
	}
	return nil, errors.New("проверенный Oodle отсутствует в установщике")
}
func readBoundedFile(p string, max int64) ([]byte, error) {
	s, e := os.Stat(p)
	if e != nil {
		return nil, e
	}
	if !s.Mode().IsRegular() || s.Size() > max || s.Size() < 1 {
		return nil, fmt.Errorf("недопустимый размер файла %s", filepath.Base(p))
	}
	return os.ReadFile(p)
}
