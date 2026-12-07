package main

import "testing"

func TestVersionDetection(t *testing.T) {
	if isPCMVersion("5.6.0.0") || !isPCMVersion("1.12.0.706") {
		t.Fatal("wrong version classification")
	}
	if v := folderGameVersion(`C:\Games\Pro.Cycling.Manager.26-v 1.12.0.706`); v != "1.12.0.706" {
		t.Fatal(v)
	}
	if v := folderGameVersion(`C:\Games\Pro Cycling Manager 26`); v != "" {
		t.Fatal(v)
	}
}
