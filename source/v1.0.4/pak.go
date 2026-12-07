package main

import (
	"bytes"
	"compress/gzip"
	"compress/zlib"
	"crypto/sha1"
	"encoding/binary"
	"errors"
	"fmt"
	"io"
	"os"
	"sort"

	"strings"
	"unicode/utf16"
)

// Read-only bounded UE PAK reader, covering v8B and v10/11 full-directory indexes.
// Unsupported, encrypted, compressed-with-unknown-codec or ambiguous assets fail closed.
var errPak = errors.New("неподдерживаемый или повреждённый индекс PAK")

const scriptAsset = "pcm/content/scripts/pcm.cxe"
const menuAsset = "pcm/content/gui/components/ho_main.xml"

type cursor struct {
	b   []byte
	bad bool
}

func (c *cursor) take(n int) []byte {
	if n < 0 || n > len(c.b) {
		c.bad = true
		return nil
	}
	x := c.b[:n]
	c.b = c.b[n:]
	return x
}
func (c *cursor) u32() uint32 {
	x := c.take(4)
	if x == nil {
		return 0
	}
	return binary.LittleEndian.Uint32(x)
}
func (c *cursor) u64() uint64 {
	x := c.take(8)
	if x == nil {
		return 0
	}
	return binary.LittleEndian.Uint64(x)
}
func (c *cursor) str() string {
	n := int(int32(c.u32()))
	if n == 0 {
		return ""
	}
	if n > 32768 || n < -32768 {
		c.bad = true
		return ""
	}
	if n > 0 {
		x := c.take(n)
		if len(x) == 0 || x[len(x)-1] != 0 {
			c.bad = true
			return ""
		}
		return string(x[:len(x)-1])
	}
	x := c.take(-n * 2)
	if len(x) == 0 || binary.LittleEndian.Uint16(x[len(x)-2:]) != 0 {
		c.bad = true
		return ""
	}
	u := make([]uint16, -n-1)
	for i := range u {
		u[i] = binary.LittleEndian.Uint16(x[i*2:])
	}
	return string(utf16.Decode(u))
}

type pakEntry struct {
	off, packed, size uint64
	method            uint32
	blocks            [][2]uint64
	flags             byte
	blockSize         uint32
}

func (c *cursor) entry() pakEntry {
	e := pakEntry{off: c.u64(), packed: c.u64(), size: c.u64(), method: c.u32()}
	c.take(20)
	if e.method != 0 {
		n := c.u32()
		if n > 65536 || uint64(n)*16 > uint64(len(c.b)) {
			c.bad = true
			return e
		}
		for i := uint32(0); i < n; i++ {
			e.blocks = append(e.blocks, [2]uint64{c.u64(), c.u64()})
		}
	}
	x := c.take(1)
	if len(x) > 0 {
		e.flags = x[0]
	}
	e.blockSize = c.u32()
	return e
}
func (c *cursor) encoded() pakEntry {
	bits := c.u32()
	if bits&63 == 63 {
		c.u32()
	}
	num := func(bit uint) uint64 {
		if bits&(1<<bit) != 0 {
			return uint64(c.u32())
		}
		return c.u64()
	}
	e := pakEntry{method: (bits >> 23) & 63}
	e.off = num(31)
	e.size = num(30)
	e.packed = e.size
	if e.method != 0 {
		e.packed = num(29)
	}
	if bits&(1<<22) != 0 {
		e.flags = 1
	}
	return e
}
func pakRead(r io.ReaderAt, off, n, limit uint64, capN uint64) ([]byte, error) {
	if off > limit || n > limit-off || n > capN {
		return nil, errPak
	}
	b := make([]byte, int(n))
	_, e := r.ReadAt(b, int64(off))
	return b, e
}
func pakIndex(r io.ReaderAt, off, n, limit uint64, want []byte) ([]byte, error) {
	b, e := pakRead(r, off, n, limit, 128<<20)
	if e != nil {
		return nil, e
	}
	h := sha1.Sum(b)
	if !bytes.Equal(h[:], want) {
		return nil, errPak
	}
	return b, nil
}
func assetKey(mount, name string) string {
	p := strings.ToLower(strings.ReplaceAll(mount+"/"+name, "\\", "/"))
	for strings.HasPrefix(p, "../") {
		p = strings.TrimPrefix(p, "../")
	}
	p = strings.Trim(p, "/")
	for strings.Contains(p, "//") {
		p = strings.ReplaceAll(p, "//", "/")
	}
	if strings.HasPrefix(p, "pcm/pcm/") {
		p = strings.TrimPrefix(p, "pcm/")
	}
	return p
}
func wantedAsset(k string) bool {
	for _, a := range atlasNames {
		for _, ext := range []string{".xml", ".uasset", ".uexp", ".ubulk"} {
			if k == "pcm/content/gui/"+a+ext {
				return true
			}
		}
	}
	return false
}
func readPakAssets(path string) (map[string][]byte, error) {
	f, e := os.Open(path)
	if e != nil {
		return nil, e
	}
	defer f.Close()
	st, e := f.Stat()
	if e != nil || st.Size() < 221 {
		return nil, errPak
	}
	limit := uint64(st.Size() - 221)
	footer, e := pakRead(f, limit, 221, uint64(st.Size()), 221)
	if e != nil {
		return nil, e
	}
	if footer[16] != 0 || binary.LittleEndian.Uint32(footer[17:]) != 0x5a6f12e1 {
		return nil, errPak
	}
	ver := binary.LittleEndian.Uint32(footer[21:])
	if ver != 8 && ver != 10 && ver != 11 {
		return nil, errPak
	}
	idx, e := pakIndex(f, binary.LittleEndian.Uint64(footer[25:]), binary.LittleEndian.Uint64(footer[33:]), limit, footer[41:61])
	if e != nil {
		return nil, e
	}
	c := cursor{b: idx}
	mount := c.str()
	count := c.u32()
	if count > 2000000 {
		return nil, errPak
	}
	entries := map[string]pakEntry{}
	add := func(k string, v pakEntry) {
		if _, ok := entries[k]; ok {
			c.bad = true
		}
		entries[k] = v
	}
	if ver == 8 {
		for i := uint32(0); i < count && !c.bad; i++ {
			k := assetKey(mount, c.str())
			v := c.entry()
			if wantedAsset(k) {
				add(k, v)
			}
		}
	} else {
		c.u64()
		if c.u32() != 0 {
			c.take(36)
		}
		if c.u32() == 0 {
			return nil, errPak
		}
		off, n := c.u64(), c.u64()
		h := c.take(20)
		if c.bad {
			return nil, errPak
		}
		dirs, e := pakIndex(f, off, n, limit, h)
		if e != nil {
			return nil, e
		}
		enc := c.take(int(c.u32()))
		nonCount := c.u32()
		if c.bad || nonCount > 2000000 {
			return nil, errPak
		}
		non := make([]pakEntry, 0, nonCount)
		for i := uint32(0); i < nonCount && !c.bad; i++ {
			non = append(non, c.entry())
		}
		d := cursor{b: dirs}
		dc := d.u32()
		if dc > 2000000 {
			return nil, errPak
		}
		for i := uint32(0); i < dc && !d.bad; i++ {
			dir := d.str()
			fc := d.u32()
			if fc > 2000000 {
				return nil, errPak
			}
			for j := uint32(0); j < fc && !d.bad; j++ {
				name := d.str()
				loc := int32(d.u32())
				k := assetKey(mount, strings.TrimPrefix(dir, "/")+name)
				if !wantedAsset(k) {
					continue
				}
				if loc == -2147483648 {
					return nil, errPak
				}
				var v pakEntry
				if loc >= 0 {
					if int(loc) >= len(enc) {
						return nil, errPak
					}
					ec := cursor{b: enc[loc:]}
					v = ec.encoded()
					if ec.bad {
						return nil, errPak
					}
				} else {
					ni := -int64(loc) - 1
					if ni < 0 || ni >= int64(len(non)) {
						return nil, errPak
					}
					v = non[ni]
				}
				add(k, v)
			}
		}
		if d.bad {
			return nil, errPak
		}
	}
	if c.bad {
		return nil, errPak
	}
	out := map[string][]byte{}
	var keys []string
	for k := range entries {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	var issues []error
	for _, k := range keys {
		data, e := readPakEntry(f, entries[k], limit, footer)
		if e != nil {
			issues = append(issues, fmt.Errorf("%s: %w", k, e))
			continue
		}
		out[k] = data
	}
	return out, errors.Join(issues...)
}
func readPakEntry(f io.ReaderAt, v pakEntry, limit uint64, footer []byte) ([]byte, error) {
	return readPakEntryDecoded(f, v, limit, footer, decodeOodle)
}

type oodleDecoder func([]byte, int) ([]byte, error)

func readPakEntryDecoded(f io.ReaderAt, v pakEntry, limit uint64, footer []byte, decode oodleDecoder) ([]byte, error) {
	if v.off > limit || v.size > 128<<20 || v.packed > 128<<20 || v.flags != 0 {
		return nil, errPak
	} // header length from actual record, bounded read
	headN := uint64(53)
	if v.method != 0 {
		b, e := pakRead(f, v.off, 52, limit, 52)
		if e != nil {
			return nil, e
		}
		n := binary.LittleEndian.Uint32(b[48:])
		if n == 0 || n > 4096 {
			return nil, errPak
		}
		headN += 4 + 16*uint64(n)
	}
	head, e := pakRead(f, v.off, headN, limit, 1<<20)
	if e != nil {
		return nil, e
	}
	c := cursor{b: head}
	actual := c.entry()
	if c.bad || actual.flags != 0 || actual.method != v.method || actual.size != v.size || actual.packed != v.packed {
		return nil, errPak
	}
	if v.method == 0 {
		if v.size != v.packed {
			return nil, errPak
		}
		return pakRead(f, v.off+headN, v.size, limit, 128<<20)
	}
	if v.method > 5 {
		return nil, errPak
	}
	codec := strings.ToLower(strings.Trim(string(footer[61+(v.method-1)*32:61+v.method*32]), "\x00 "))
	var out bytes.Buffer
	if actual.blockSize == 0 || uint64(actual.blockSize) > 128<<20 || (v.size+uint64(actual.blockSize)-1)/uint64(actual.blockSize) != uint64(len(actual.blocks)) {
		return nil, errPak
	}
	var packedTotal uint64
	for _, b := range actual.blocks {
		if b[0] < headN || b[1] < b[0] || b[1] > limit-v.off {
			return nil, errPak
		}
		chunk, e := pakRead(f, v.off+b[0], b[1]-b[0], limit, 128<<20)
		if e != nil {
			return nil, e
		}
		packedTotal += uint64(len(chunk))
		want := int(actual.blockSize)
		if left := int(v.size) - out.Len(); left < want {
			want = left
		}
		if want <= 0 {
			return nil, errPak
		}
		if codec == "oodle" {
			data, e := decode(chunk, want)
			if e != nil {
				return nil, fmt.Errorf("Oodle: %w", e)
			}
			if len(data) != want {
				return nil, errPak
			}
			out.Write(data)
			continue
		}
		var r io.ReadCloser
		switch codec {
		case "zlib":
			r, e = zlib.NewReader(bytes.NewReader(chunk))
		case "gzip":
			r, e = gzip.NewReader(bytes.NewReader(chunk))
		default:
			return nil, fmt.Errorf("сжатие %s не поддерживается", codec)
		}
		if e != nil {
			return nil, e
		}
		written, e := io.Copy(&out, io.LimitReader(r, int64(want)+1))
		r.Close()
		if e != nil || written != int64(want) || uint64(out.Len()) > v.size {
			return nil, errPak
		}
	}
	if uint64(out.Len()) != v.size || packedTotal != v.packed {
		return nil, errPak
	}
	return out.Bytes(), nil
}
