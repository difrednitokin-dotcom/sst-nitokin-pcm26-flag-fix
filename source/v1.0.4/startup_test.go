package main

import (
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"
)

func TestUIReadinessRetries(t *testing.T) {
	var calls atomic.Int32
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if calls.Add(1) < 3 {
			w.WriteHeader(503)
			return
		}
		w.Write([]byte(`<div id="root"></div>`))
	}))
	defer srv.Close()
	if e := waitHTTPReady(srv.URL); e != nil {
		t.Fatal(e)
	}
	if calls.Load() < 3 {
		t.Fatal("probe did not retry")
	}
}

func TestEmbeddedInterfaceRoute(t *testing.T) {
	const prefix = "/test-session/"
	srv := httptest.NewServer(http.StripPrefix(prefix, http.FileServer(http.Dir("web"))))
	defer srv.Close()
	if err := waitHTTPReady(srv.URL + prefix); err != nil {
		t.Fatal(err)
	}
}
