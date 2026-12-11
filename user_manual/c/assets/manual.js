'use strict';

const theme_button = document.querySelector('.theme-switch');
const operating_system = matchMedia('(prefers-color-scheme: dark)');
const effective_theme = () => document.documentElement.dataset.theme || (operating_system.matches ? 'dark' : 'light');
function show_theme_state() {
	theme_button.setAttribute('aria-pressed', String(effective_theme() === 'dark'));
}
theme_button.hidden = false;
show_theme_state();
operating_system.addEventListener('change', show_theme_state);
theme_button.addEventListener('click', () => {
	const next = effective_theme() === 'dark' ? 'light' : 'dark';
	document.documentElement.dataset.theme = next;
	try { localStorage.setItem('gurum-manual-theme', next); } catch {}
	show_theme_state();
});

function same_site_destination(link) {
	const target = new URL(link, location.href);
	if (location.protocol === 'file:' && document.documentElement.dataset.theme) {
		target.searchParams.set('theme', document.documentElement.dataset.theme);
	}
	return target.href;
}
const language = document.querySelector('.language');
language.hidden = false;
language.addEventListener('change', () => {
	const next = language.value;
	if (next !== 'ko' && next !== 'en') return;
	location.href = same_site_destination('../' + next + '/' + language.dataset.file + location.hash);
});
if (location.protocol === 'file:') {
	document.addEventListener('click', event => {
		const a = event.target.closest('a[href]');
		if (!a || !document.documentElement.dataset.theme) return;
		const raw = a.getAttribute('href');
		if (/^(?:\.\.\/(?:en|ko)\/)?[a-z-]+\.html(?:#s-[\d-]+)?$/.test(raw)) {
			a.href = same_site_destination(raw);
		}
	});
}

const sections = document.querySelector('.section-index details');
const chapters = document.querySelector('.chapter-index details');
const active_chapter = chapters?.querySelector('.chapter-link[aria-current="page"]');
if (matchMedia('(max-width: 1120px)').matches && sections) sections.open = false;
if (matchMedia('(max-width: 760px)').matches && chapters && (!active_chapter || location.hash)) chapters.open = false;

function set_chapter_sections(button, panel, is_open) {
	panel.hidden = !is_open;
	button.setAttribute('aria-expanded', String(is_open));
	button.setAttribute('aria-label', is_open ? button.dataset.closeLabel : button.dataset.openLabel);
}
for (const button of document.querySelectorAll('.chapter-disclosure')) {
	const panel = document.getElementById(button.getAttribute('aria-controls'));
	button.hidden = false;
	button.addEventListener('click', () => set_chapter_sections(button, panel, panel.hidden));
}
active_chapter?.addEventListener('click', event => {
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	event.preventDefault();
	const button = active_chapter.parentElement.querySelector('.chapter-disclosure');
	const panel = document.getElementById(button.getAttribute('aria-controls'));
	set_chapter_sections(button, panel, true);
	if (location.hash) {
		const chapter_url = new URL(location.href);
		chapter_url.hash = '';
		try { history.pushState(null, '', chapter_url); }
		catch { location.assign(active_chapter.href); return; }
		select_section();
	}
	window.scrollTo(0, 0);
});
function select_section() {
	for (const link of document.querySelectorAll('.section-index a, .chapter-subsections a')) {
		const target = new URL(link.href);
		if (target.pathname === location.pathname && target.hash === location.hash) {
			link.setAttribute('aria-current', 'location');
		} else {
			link.removeAttribute('aria-current');
		}
	}
}
window.addEventListener('hashchange', select_section);
select_section();

async function copy_text(text) {
	if (navigator.clipboard && window.isSecureContext) {
		try {
			await navigator.clipboard.writeText(text);
			return true;
		} catch {}
	}
	const input = document.createElement('textarea');
	input.value = text;
	input.style.position = 'fixed';
	input.style.opacity = '0';
	document.body.append(input);
	input.select();
	const copied = document.execCommand('copy');
	input.remove();
	return copied;
}
for (const button of document.querySelectorAll('.copy-code')) {
	button.hidden = false;
	button.addEventListener('click', async () => {
		const source = button.closest('.listing').querySelector('code').textContent;
		let result = false;
		try { result = await copy_text(source); } catch {}
		button.textContent = result ? document.body.dataset.copied : document.body.dataset.copyError;
		button.focus({preventScroll: true});
		window.setTimeout(() => { button.textContent = document.body.dataset.copy; }, 2300);
	});
}

const dialog = document.querySelector('.search-dialog');
const search_button = document.querySelector('.open-search');
const query_field = dialog.querySelector('input');
const results = dialog.querySelector('.search-results');
const index = (window.manualSearchIndex || []).map(entry => ({
	...entry,
	title_key: entry.title.normalize('NFKC').toLowerCase(),
	body_key: entry.text.normalize('NFKC').toLowerCase()
}));
function search() {
	results.replaceChildren();
	const input = query_field.value.trim().normalize('NFKC').toLowerCase();
	if (!input) return;
	const terms = input.split(/\s+/).slice(0, 12);
	const ranked = [];
	for (const entry of index) {
		const weight = terms.reduce((count, word) => count + (entry.title_key.includes(word) ? 6 : entry.body_key.includes(word) ? 1 : -100), 0);
		if (weight > 0) ranked.push({entry, weight});
	}
	ranked.sort((a, b) => b.weight - a.weight);
	for (const {entry} of ranked.slice(0, 14)) {
		const item = document.createElement('li');
		const link = document.createElement('a');
		const title = document.createElement('strong');
		link.href = same_site_destination(entry.href);
		link.dataset.manualHref = entry.href;
		title.textContent = entry.title;
		link.append(title);
		const match = entry.body_key.indexOf(terms[0]);
		if (entry.text) {
			const preview = document.createElement('span');
			preview.className = 'hit-preview';
			const start = Math.max(0, match-46);
			preview.textContent = (start ? '…' : '') + entry.text.slice(start, start+152) + (start+152 < entry.text.length ? '…' : '');
			link.append(preview);
		}
		link.addEventListener('click', () => {
			if (entry.href.split('#')[0] === location.pathname.split('/').at(-1)) dialog.close();
		});
		item.append(link);
		results.append(item);
	}
	if (!ranked.length) {
		const item = document.createElement('li');
		item.className = 'no-result';
		item.textContent = document.body.dataset.noResults;
		results.append(item);
	}
}
function open_search() {
	if (!dialog.open) dialog.showModal();
	query_field.focus();
}
if (typeof dialog.showModal === 'function' && index.length) {
	search_button.hidden = false;
	search_button.addEventListener('click', open_search);
	query_field.addEventListener('input', search);
	query_field.addEventListener('keydown', event => {
		if (event.key === 'Enter' && results.querySelector('a')) {
			event.preventDefault();
			results.querySelector('a').click();
		}
	});
	document.addEventListener('keydown', event => {
		if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
			event.preventDefault();
			open_search();
		}
	});
	dialog.addEventListener('close', () => search_button.focus());
}
