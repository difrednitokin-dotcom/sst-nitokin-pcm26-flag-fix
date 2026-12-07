package main

import (
	"encoding/json"
	"fmt"
	"os"
	"strings"
	"syscall"
	"unsafe"
)

func main() {
	if len(os.Args) >= 3 && os.Args[1] == "--worker" {
		runWorker()
		return
	}
	if e := desktop(); e != nil {
		syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(wide(e.Error()))), uintptr(unsafe.Pointer(wide("SST Ξ NITOKIN"))), 0x10)
	}
}
func runWorker() {
	type result struct {
		OK      bool   `json:"ok"`
		Message string `json:"message"`
		Path    string `json:"path"`
	}
	r := result{}
	defer func() {
		if p := recover(); p != nil {
			r.Message = fmt.Sprintf("Ошибка: %v", p)
		}
		json.NewEncoder(os.Stdout).Encode(r)
	}()
	if len(os.Args) != 4 {
		r.Message = "Неверные параметры"
		return
	}
	root, e := rootPath(os.Args[3])
	if e != nil {
		r.Message = e.Error()
		return
	}
	switch strings.ToLower(os.Args[2]) {
	case "install", "install-online":
		allowDecoderDownload = strings.EqualFold(os.Args[2], "install-online")
		r.Path, e = install(root, func(string) {})
	case "remove":
		e = uninstall(root)
	default:
		e = fmt.Errorf("Неизвестная команда")
	}
	if e != nil {
		r.Message = e.Error()
		return
	}
	r.OK = true
	if strings.HasPrefix(os.Args[2], "install") {
		r.Message = "Модификация установлена. Проверьте флаг в игре."
	} else {
		r.Message = "Модификация удалена. Оригинальные файлы не менялись."
	}
}
