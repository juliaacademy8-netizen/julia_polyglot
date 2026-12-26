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
    { title: 'Christmas: where did it come from? 🎅', note: 'Watch and discuss: Why do we celebrate on 25 December? Who was the real Santa Claus? Which “fact” surprised you most?', items: [
      { id: '4wmp0HPCOxk', t: 'Origins of Christmas (HISTORY)', d: 'Roman Saturnalia, 25 December, the first Christmas trees · 3 min' },
      { id: 'RbUVKXdu4lQ', t: 'A Brief History of Santa (CGP Grey)', d: 'From Saint Nicholas of Myra to Santa Claus · 4 min' },
      { id: '2LPZCtx3cfE', t: 'Christmas traditions, explained', d: 'Trees, stockings, mistletoe, carols — where they come from' },
      { id: 'lQ7z0i0t160', t: '12 Popular Christmas Myths That Are Totally False (Weird History)', d: 'Myth or fact? Pause and guess before each answer · 6 min' }
    ] },
    { title: 'Christmas around the world 🌍', note: 'Speaking: Which tradition would you like to try? Which one is the strangest? How is New Year celebrated in Uzbekistan?', items: [
      { id: 'VNd15gTzslA', t: 'Top 10 Christmas Celebrations Around the World', d: 'Markets, lights, parades in 10 countries' },
      { id: '9uS3Bf0lFrk', t: '7 Strange Christmas Traditions From Around the World (Thoughty2)', d: 'Iceland, Catalonia, Venezuela and more · 11 min' },
      { id: '46JaN2NZoks', t: 'How KFC Became a Christmas Tradition in Japan (Cheddar)', d: 'How one advert in 1974 created a tradition' },
      { id: 'eH3kVX6_CKk', t: 'Krampus: the creepiest Christmas creature (DW)', d: 'Austria and Bavaria: Santa’s scary helper' }
    ] },
    { title: 'The biggest Christmas tree in the world 🎄', note: 'Guess first: How tall is the world’s biggest Christmas tree? 50 m, 200 m or 750 m? Then watch and check.', items: [
      { id: '2MI99fMZtbQ', t: 'Small Italian Town Home to World’s Largest Christmas Tree (Inside Edition)', d: 'Gubbio, Italy: a 750-metre tree of lights on a mountain' },
      { id: 'N-HgypIXwYE', t: 'The highest Christmas tree in the world — IJsselstein, Netherlands', d: 'A TV tower that becomes a Christmas tree every December' }
    ] },
    { title: 'Did you know? 15 Christmas facts 🎁', note: 'Read the facts. Choose the 3 most surprising ones and tell your partner why. Then write 2 facts about New Year in Uzbekistan.', facts: [
      'More than two billion people in the world celebrate Christmas.',
      'The date 25 December is not in the Bible. Early Christians chose it, close to the Roman winter festival Saturnalia and the winter solstice.',
      'In “Xmas”, the X is the Greek letter chi — the first letter of “Christ” (Χριστός) in Greek. So “Xmas” is not a modern short form.',
      'The real Santa Claus was Saint Nicholas, a 4th-century bishop of Myra — today the town of Demre in Turkey. The Dutch called him “Sinterklaas”, and that became “Santa Claus”.',
      'Christmas trees came from Germany in the 16th century. They became popular in Britain after Queen Victoria and Prince Albert put one up in the 1840s.',
      'The world’s biggest Christmas tree is in Gubbio, Italy: about 750 metres tall, made of lights on the side of Mount Ingino. It is lit every year on 7 December and has been in the Guinness Book of Records since 1991.',
      'The tallest real (cut) Christmas tree was a 67-metre Douglas fir in Seattle, USA, in 1950.',
      'Rio de Janeiro in Brazil has a floating Christmas tree on a lake, with about 3 million lights.',
      'In Japan, Christmas is not a public holiday, but millions of families eat KFC fried chicken on Christmas Eve — thanks to an advert from 1974: “Kentucky for Christmas!”.',
      'In Catalonia (Spain), children hit a wooden log called “Caga Tió” with sticks until it “gives” them sweets and presents.',
      'In Caracas, Venezuela, people go to early Christmas church services on roller skates.',
      'In Austria and southern Germany, a scary monster called Krampus visits naughty children in early December.',
      'In Sweden, the town of Gävle builds a giant straw goat every year — and people often try to burn it!',
      'In Ukraine, people decorate Christmas trees with spider webs. A legend says a spider decorated a poor family’s tree.',
      'Orthodox Christians — in Russia, Ukraine, Georgia, Serbia and Ethiopia — celebrate Christmas on 7 January.'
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
    if (App.isFree()) return App.freeVideosPage(el); // free course: only its own lesson videos (public/free-videos.js)
    el.innerHTML = App.head(t('Videos'), t('Watch, listen and learn. Press a video to play it here, or open it on YouTube.')) +
      SECTIONS.map((s, si) => '<div class="card stack" style="margin-bottom:16px"><div><h2>' + esc(s.title) + '</h2><p class="small muted">' + esc(s.note) + '</p></div>' +
        (s.facts ? '<ol class="stack-sm" style="margin:0;padding-left:22px;line-height:1.55">' + s.facts.map(f => '<li>' + esc(f) + '</li>').join('') + '</ol>' : '') +
        '<div class="grid">' + (s.items || []).map((v, vi) => '<div class="stack-sm"><div class="vbox" data-v="' + si + '_' + vi + '" role="button" tabindex="0" aria-label="' + esc(v.t) + '" style="position:relative;aspect-ratio:16/9;border-radius:10px;overflow:hidden;cursor:pointer;background:#000 url(https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg) center/cover">' +
          '<span style="position:absolute;inset:0;display:grid;place-items:center"><span style="width:58px;height:58px;border-radius:50%;background:rgba(0,0,0,.65);color:#fff;display:grid;place-items:center;font-size:24px">▶</span></span></div>' +
          '<b class="small">' + esc(v.t) + '</b><div class="tiny muted">' + esc(v.d) + '</div><div><a class="btn sm" href="https://www.youtube.com/watch?v=' + v.id + '" target="_blank" rel="noopener">' + icon('link') + esc(t('Open on YouTube')) + '</a></div></div>').join('') + '</div></div>').join('');
    $$('[data-v]', el).forEach(b => {
      const play = () => { const [si, vi] = b.dataset.v.split('_').map(Number); const v = SECTIONS[si].items[vi];
        b.outerHTML = '<iframe style="width:100%;aspect-ratio:16/9;border:0;border-radius:10px" src="https://www.youtube-nocookie.com/embed/' + v.id + '?autoplay=1&rel=0" title="' + esc(v.t) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>'; };
      b.onclick = play; b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); } };
    });
  };
})();
