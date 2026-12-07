//go:build !windows

package main

import "errors"

func setDecoderRoot(root string)              {}
func processGuard() error                     { return nil }
func decodeOodle([]byte, int) ([]byte, error) { return nil, errors.New("Oodle: Windows only") }
