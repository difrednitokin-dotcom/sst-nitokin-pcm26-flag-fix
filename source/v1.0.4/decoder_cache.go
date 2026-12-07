package main

import (
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"time"
)

const decoderURL = "https://raw.githubusercontent.com/WorkingRobot/OodleUE/main/Engine/Source/Programs/Shared/EpicGames.Oodle/Sdk/2.9.10/win/redist/oo2core_9_win64.dll"

func decoderCacheDir() string {
	if base := os.Getenv("LOCALAPPDATA"); base != "" {
		return filepath.Join(base, "SST-NITOKIN", "FlagFix")
	}
	return ""
}

func cacheVerifiedDecoder(dir string, b []byte, expected string) error {
	if dir == "" || hashBytes(b) != expected {
		return fmt.Errorf("Oodle: недопустимый кеш или SHA-256")
	}
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	target := filepath.Join(dir, "oo2core_9_win64.dll")
	if old, err := readBoundedFile(target, 16<<20); err == nil && hashBytes(old) == expected {
		return nil
	}
	f, err := os.CreateTemp(dir, ".oodle-*.tmp")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name())
	_, err = f.Write(b)
	if err == nil {
		err = f.Sync()
	}
	if ce := f.Close(); err == nil {
		err = ce
	}
	if err != nil {
		return err
	}
	return os.Rename(f.Name(), target)
}

func downloadDecoder() ([]byte, error) {
	client := &http.Client{Timeout: 45 * time.Second, CheckRedirect: func(req *http.Request, via []*http.Request) error {
		return fmt.Errorf("Oodle: перенаправление запрещено")
	}}
	resp, err := client.Get(decoderURL)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("HTTP %d", resp.StatusCode)
	}
	b, err := io.ReadAll(io.LimitReader(resp.Body, (16<<20)+1))
	if err != nil {
		return nil, err
	}
	if len(b) > 16<<20 || hashBytes(b) != decoderSHA {
		return nil, fmt.Errorf("Oodle: SHA-256 не совпадает; файл отклонён")
	}
	return b, nil
}
