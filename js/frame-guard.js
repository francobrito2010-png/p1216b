// anti-clickjacking (frame-guard)
if (window.top !== window.self) { document.documentElement.style.display = "none"; try { window.top.location = window.self.location.href } catch {} }
