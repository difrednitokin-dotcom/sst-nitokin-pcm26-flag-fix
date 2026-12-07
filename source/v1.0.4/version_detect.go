package main

import (
	"regexp"
	"strings"
)

var gameVersionPattern = regexp.MustCompile(`^1\.[0-9]+\.[0-9]+\.[0-9]+$`)
var folderVersionPattern = regexp.MustCompile(`(?i)(?:^|[^0-9.])(1\.[0-9]+\.[0-9]+\.[0-9]+)(?:$|[^0-9.])`)

func isPCMVersion(s string) bool { return gameVersionPattern.MatchString(s) }
func folderGameVersion(path string) string {
	parts := strings.FieldsFunc(path, func(r rune) bool { return r == '/' || r == '\\' })
	if len(parts) == 0 {
		return ""
	}
	name := parts[len(parts)-1]
	m := folderVersionPattern.FindStringSubmatch(name)
	if len(m) == 2 {
		return m[1]
	}
	return ""
}
