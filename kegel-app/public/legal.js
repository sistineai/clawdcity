// Puts the seller's name and support email, set on the server, into the page.
fetch('api/config').then(r => r.json()).then(c => { for (const e of document.querySelectorAll('[data-c]')) if (c[e.dataset.c]) e.textContent = c[e.dataset.c]; }).catch(() => {});
