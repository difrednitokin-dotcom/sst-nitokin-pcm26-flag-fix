package main

import (
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

// Probe the actual embedded UI before launching any external browser.
func waitHTTPReady(url string) error {
	client := &http.Client{Transport: &http.Transport{Proxy: nil}, Timeout: 1 * time.Second}
	defer client.CloseIdleConnections()
	deadline := time.Now().Add(5 * time.Second)
	var last error
	for {
		res, err := client.Get(url)
		if err == nil {
			b, readErr := io.ReadAll(io.LimitReader(res.Body, 65536))
			res.Body.Close()
			if readErr == nil && res.StatusCode == 200 && strings.Contains(string(b), "id=\"root\"") {
				return nil
			}
			last = fmt.Errorf("HTTP %d: unexpected interface response", res.StatusCode)
		} else {
			last = err
		}
		if time.Now().After(deadline) {
			return last
		}
		time.Sleep(100 * time.Millisecond)
	}
}
