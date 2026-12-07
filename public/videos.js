/* Video corner: hand-picked YouTube videos for A1 learners (Units 10–13) and Christmas songs.
 * Edit the list below to add or remove videos: id = the 11 letters after "v=" in a YouTube link. */
(function () {
  'use strict';
  const { esc, icon, $$ } = UI;
  const V = App.views;
  const SECTIONS = [
    { title: 'Christmas songs 🎄', note: 'Listen, sing along and write 5 new words in your notebook.', items: [
      { id: 'yXQViqx6GMY', t: 'Mariah Carey — All I Want for Christmas Is You', d: 'Words: Christmas, present, tree, snow, wish' },
      { id: 'nlR0MkrRklg', t: 'Ariana Grande — Santa Tell Me', d: 'Questions with “Are you…?”, “Is it…?”' },
      { id: 'Q_yuO8UNGmY', t: 'Ed Sheeran & Elton John — Merry Christmas', d: 'Easy chorus to sing together' },
      { id: 'E8gmARGvPlI', t: 'Wham! — Last Christmas', d: 'Past Simple: gave, saw, said' },
      { id: 'LUjn3RpkcKY', t: 'Justin Bieber — Mistletoe', d: 'Words: fire, mistletoe, family' },
      { id: 's_eCNuHS6kk', t: 'Sabrina Carpenter — A Nonsense Christmas (audio)', d: 'New, fun Christmas song' }
    ] },
    { title: 'Christmas in English', note: 'Watch and answer: How do people celebrate Christmas? How do you celebrate New Year?', items: [
      { id: 'Q03hGZQUzMw', t: 'Talking about Christmas traditions in English', d: 'Traditions, food, presents' },
      { id: 'DJIK4ZBn54E', t: 'Christmas traditions around the world', d: 'A short story for English learners' }
    ] },
    { title: 'Unit 10 — Food', note: 'Speaking after watching: What is your favourite food? What do you eat for breakfast?', items: [
      { id: '4C4wlOAscvY', t: 'Talking about food — Real Easy English (BBC Learning English)', d: 'Much / many / a lot of, food words' },
      { id: 'KKx7fnVfRws', t: 'Ordering food at a restaurant', d: 'I’d like…, Can I have…?' }
    ] },
    { title: 'Unit 11 — Travel', note: 'Speaking after watching: What is the best place you have visited?', items: [
      { id: 'z6E7t29sg0Y', t: 'The Vocabulary Show: Travel (BBC Learning English)', d: '27 travel words and expressions' },
      { id: 'OldAmhcqLZU', t: 'English at the airport — practice for beginners', d: 'Check-in, passport, boarding pass' }
    ] },
    { title: 'Unit 12 — Feelings', note: 'Speaking after watching: How do you feel today? Why?', items: [
      { id: 'HUpaocPXOkQ', t: 'Emotions and feelings — vocabulary for beginners', d: 'happy, nervous, bored, tired…' },
      { id: 'J0vhEuxC4Gw', t: 'How to describe emotions in English', d: 'because / so sentences' }
    ] },
    { title: 'Unit 13 — Nature & weather', note: 'Speaking after watching: What will the weather be like tomorrow? It might…', items: [
      { id: 'z6MEWTghoiM', t: 'Weather vocabulary for beginning English learners', d: 'sunny, cloudy, windy, snowy…' },
      { id: 'zjHri_3dp_E', t: 'Nature vocabulary in English', d: 'mountain, river, forest, lake…' }
    ] }
  ];

  V.videos = async function (el) {
    el.innerHTML = App.head(t('Videos'), t('Watch, listen and learn. Press a video to play it here, or open it on YouTube.')) +
      SECTIONS.map((s, si) => '<div class="card stack" style="margin-bottom:16px"><div><h2>' + esc(s.title) + '</h2><p class="small muted">' + esc(s.note) + '</p></div>' +
        '<div class="grid">' + s.items.map((v, vi) => '<div class="stack-sm"><div class="vbox" data-v="' + si + '_' + vi + '" role="button" tabindex="0" aria-label="' + esc(v.t) + '" style="position:relative;aspect-ratio:16/9;border-radius:10px;overflow:hidden;cursor:pointer;background:#000 url(https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg) center/cover">' +
          '<span style="position:absolute;inset:0;display:grid;place-items:center"><span style="width:58px;height:58px;border-radius:50%;background:rgba(0,0,0,.65);color:#fff;display:grid;place-items:center;font-size:24px">▶</span></span></div>' +
          '<b class="small">' + esc(v.t) + '</b><div class="tiny muted">' + esc(v.d) + '</div><div><a class="btn sm" href="https://www.youtube.com/watch?v=' + v.id + '" target="_blank" rel="noopener">' + icon('link') + esc(t('Open on YouTube')) + '</a></div></div>').join('') + '</div></div>').join('');
    $$('[data-v]', el).forEach(b => {
      const play = () => { const [si, vi] = b.dataset.v.split('_').map(Number); const v = SECTIONS[si].items[vi];
        b.outerHTML = '<iframe style="width:100%;aspect-ratio:16/9;border:0;border-radius:10px" src="https://www.youtube-nocookie.com/embed/' + v.id + '?autoplay=1&rel=0" title="' + esc(v.t) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>'; };
      b.onclick = play; b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); } };
    });
  };
})();
