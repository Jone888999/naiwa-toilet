package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestIsProjectRoot(t *testing.T) {
	dir := t.TempDir()
	if isProjectRoot(dir) {
		t.Fatalf("empty dir must not be a project root")
	}

	frontend := filepath.Join(dir, "frontend")
	if err := os.Mkdir(frontend, 0o755); err != nil {
		t.Fatal(err)
	}
	if !isProjectRoot(dir) {
		t.Fatalf("dir with frontend/ must be a project root")
	}

	// A built binary next to frontend/dist but without go.mod (container
	// layout) must still resolve the root.
	if err := os.RemoveAll(frontend); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "go.mod"), []byte("module naiwa\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if !isProjectRoot(dir) {
		t.Fatalf("dir with go.mod must be a project root")
	}
}
