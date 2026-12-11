'use strict';
try {
	const value = new URL(location.href).searchParams.get('theme') || localStorage.getItem('gurum-manual-theme');
	if (value === 'light' || value === 'dark') document.documentElement.dataset.theme = value;
} catch {}
