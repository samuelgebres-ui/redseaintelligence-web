'use strict';
(() => {
  if (!window.frameElement) return;
  const mode = new URLSearchParams(location.search).get('mode');
  if (!['reports','registry','embed','cite'].includes(mode)) return;
  const area = document.getElementById(mode);
  for (const section of document.querySelectorAll('body > section')) if (section!==area) section.remove();
  const paper = parent.document;
  const find = id => document.getElementById(id);
  const all = query => Array.from(paper.querySelectorAll(query));
  function announce(text) { area.querySelector('output').textContent = text; }
  function reset(reload) {
    area.querySelector('button').onclick = () => {
      area.querySelectorAll('input,select').forEach(control => {control.value='';});
      reload();
    };
    area.oninput = reload;
    area.onchange = reload;
    reload();
  }
  async function copy(text) {
    const box = area.querySelector('textarea');
    box.value = text;
    try {
      await navigator.clipboard.writeText(text);
      announce('Copied to clipboard.');
    } catch {
      box.focus();
      box.select();
      announce('Text selected. Use Copy on your device.');
    }
  }
  if (mode==='reports') {
    const works = all('[data-theme][data-country]');
    reset(() => {
      let count = 0;
      for (const work of works) {
        const country = find('country').value, theme = find('theme').value;
        work.hidden = !!((country && !work.dataset.country.split(' ').includes(country))
                    || (theme && work.dataset.theme !== theme));
        if (!work.hidden) count++;
      }
      for (const shelf of all('[data-shelf]')) shelf.hidden = !shelf.querySelector('[data-theme]:not([hidden])');
      announce(count ? count+' of '+works.length+' publications' : 'No matching publications. Clear one filter.');
    });
  }
  if (mode==='registry') {
    reset(() => {
      const search = find('query').value.trim().toLowerCase(), state = find('access').value;
      let count = 0;
      for (const row of all('tr[data-state]')) {
        row.hidden = !!((state && row.dataset.state!==state) ||
          (search && !Array.from(row.cells).map(cell=>cell.textContent).join(' ').toLowerCase().includes(search)));
        if (!row.hidden) count++;
      }
      for (const group of all('[data-register]')) {
        const n = group.querySelectorAll('tr[data-state]:not([hidden])').length;
        group.hidden = !n;
        group.open = !!(state || search);
        group.querySelector('summary').textContent = group.querySelector('tr[data-state]').dataset.state+' · '+n+(n===1?' source':' sources');
      }
      announce(count ? count+' sources' : 'No matching sources. Try a registry ID.');
    });
  }
  if (mode==='embed') {
    const update = () => {
      const t = find('theater'), d = find('dimension');
      const hash = new URLSearchParams({r:t.value,dim:d.value}).toString();
      const title = 'Red Sea Intelligence · '+t.selectedOptions[0].textContent+' · '+d.selectedOptions[0].textContent;
      const preview = find('preview');
      preview.title = title;
      preview.src = '../embed/index.html#'+hash;
      find('code').value = '<iframe title="'+title.replace(/&/g,'&amp;')+'" width="100%" height="560" loading="lazy" referrerpolicy="no-referrer" src="https://redseaintelligence.org/embed/#'+hash.replace(/&/g,'&amp;')+'"></iframe>';
      announce('');
    };
    area.onchange = update;
    find('copyEmbed').onclick = () => copy(find('code').value);
    update();
  }
  if (mode==='cite') {
    let format = 'Legal';
    const citation = () => {
      const work = all('[data-work]').find(row => row.dataset.work===find('publication').value);
      const ref = work.querySelector('[data-format="'+format+'"]').textContent;
      find('reference').value = ref;
      announce(format+' citation');
      return ref;
    };
    for (const button of area.querySelectorAll('button')) {
      button.onclick = () => {format=button.value;copy(citation());};
    }
    area.onchange = citation;
    citation();
  }
  area.hidden = false;
  frameElement.hidden = false;
  const resize = () => {frameElement.height = Math.ceil(area.getBoundingClientRect().bottom)+5;};
  new ResizeObserver(resize).observe(area);
  resize();
})();
