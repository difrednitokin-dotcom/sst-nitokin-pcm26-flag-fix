package main

import (
	"fmt"
	"sync/atomic"
	"syscall"
	"unsafe"
)

var windowTitle string
var nativeWindow atomic.Uintptr
var user32 = syscall.NewLazyDLL("user32.dll")
var gdi32 = syscall.NewLazyDLL("gdi32.dll")
var dwm = syscall.NewLazyDLL("dwmapi.dll")

func uw(n string, a ...uintptr) uintptr { r, _, _ := user32.NewProc(n).Call(a...); return r }
func appWindow() uintptr                { return nativeWindow.Load() }

type winRect struct{ Left, Top, Right, Bottom int32 }
type winPoint struct{ X, Y int32 }
type monitorInfo struct {
	Size          uint32
	Monitor, Work winRect
	Flags         uint32
}

const (
	swpNoMove     = 2
	swpNoSize     = 1
	swpNoZOrder   = 4
	swpNoActivate = 16
	wmFit         = 0x8001
	wmAction      = 0x8002
)

func configureDPI() {
	if p := user32.NewProc("SetProcessDpiAwarenessContext"); p.Find() == nil {
		if r, _, _ := p.Call(^uintptr(3)); r != 0 {
			return
		}
	}
	uw("SetProcessDPIAware")
}
func windowDPI(h uintptr) int32 {
	if p := user32.NewProc("GetDpiForWindow"); p.Find() == nil {
		if r, _, _ := p.Call(h); r >= 96 && r <= 480 {
			return int32(r)
		}
	}
	return 96
}
func windowWork(h uintptr) winRect {
	m := uw("MonitorFromWindow", h, 2)
	mi := monitorInfo{Size: uint32(unsafe.Sizeof(monitorInfo{}))}
	if m != 0 && uw("GetMonitorInfoW", m, uintptr(unsafe.Pointer(&mi))) != 0 {
		return mi.Work
	}
	return winRect{0, 0, int32(uw("GetSystemMetrics", 0)), int32(uw("GetSystemMetrics", 1))}
}
func constrain(r winRect, w, h int32, work winRect) (int32, int32, int32, int32) {
	if w > work.Right-work.Left {
		w = work.Right - work.Left
	}
	if h > work.Bottom-work.Top {
		h = work.Bottom - work.Top
	}
	x, y := r.Left, r.Top
	if x+w > work.Right {
		x = work.Right - w
	}
	if x < work.Left {
		x = work.Left
	}
	if y+h > work.Bottom {
		y = work.Bottom - h
	}
	if y < work.Top {
		y = work.Top
	}
	return x, y, w, h
}
func fitWindow(w, h int) {
	hw := appWindow()
	if hw == 0 || uw("IsIconic", hw) != 0 || w != 520 || h < 200 || h > 2000 {
		return
	}
	dpi := windowDPI(hw)
	var r winRect
	uw("GetWindowRect", hw, uintptr(unsafe.Pointer(&r)))
	x, y, ww, hh := constrain(r, int32(w)*dpi/96, int32(h)*dpi/96, windowWork(hw))
	if ww > 0 && hh > 0 && (x != r.Left || y != r.Top || ww != r.Right-r.Left || hh != r.Bottom-r.Top) {
		uw("SetWindowPos", hw, 0, uintptr(x), uintptr(y), uintptr(ww), uintptr(hh), swpNoZOrder|swpNoActivate)
	}
}
func requestFit(w, h int) {
	if hw := appWindow(); hw != 0 && w == 520 && h >= 200 && h <= 2000 {
		uw("PostMessageW", hw, wmFit, uintptr(w), uintptr(h))
	}
}
func windowAction(action string) {
	var code uintptr
	switch action {
	case "minimize":
		code = 1
	case "close":
		code = 2
	case "drag":
		code = 3
	default:
		return
	}
	if hw := appWindow(); hw != 0 {
		uw("PostMessageW", hw, wmAction, code, 0)
	}
}

var shapeHwnd uintptr
var shapeW, shapeH, shapeDPI int32

func applyRegion(h uintptr) {
	var r winRect
	if uw("GetClientRect", h, uintptr(unsafe.Pointer(&r))) == 0 || r.Right <= 0 || r.Bottom <= 0 {
		return
	}
	dpi := windowDPI(h)
	if h == shapeHwnd && r.Right == shapeW && r.Bottom == shapeH && dpi == shapeDPI {
		return
	}
	shapeHwnd, shapeW, shapeH, shapeDPI = h, r.Right, r.Bottom, dpi
	radius := uintptr(32 * dpi / 96)
	reg, _, _ := gdi32.NewProc("CreateRoundRectRgn").Call(0, 0, uintptr(r.Right+1), uintptr(r.Bottom+1), radius, radius)
	if reg != 0 && uw("SetWindowRgn", h, reg, 1) == 0 {
		gdi32.NewProc("DeleteObject").Call(reg)
	}
}
func openAuthorLink(url string) error {
	switch url {
	case "https://difrednitokin-dotcom.github.io/nitokin-pcm26/", "https://t.me/nitokin", "https://github.com/difrednitokin-dotcom":
	default:
		return fmt.Errorf("unknown URL")
	}
	r, _, _ := syscall.NewLazyDLL("shell32.dll").NewProc("ShellExecuteW").Call(appWindow(), uintptr(unsafe.Pointer(wide("open"))), uintptr(unsafe.Pointer(wide(url))), 0, 0, 1)
	if r <= 32 {
		return fmt.Errorf("ShellExecuteW: %d", r)
	}
	return nil
}
