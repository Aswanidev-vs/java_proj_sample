// Dialectic toggle: thesis -> antithesis -> synthesis reveal.
// The card is the page's one interactive moment; everything else is print.
(function () {
  var toggle = document.getElementById('dialectic-toggle');
  var card = document.getElementById('dialectic-card');
  var label = document.getElementById('dialectic-label');
  var text = document.getElementById('dialectic-text');
  var note = document.getElementById('dialectic-note');
  var synthesis = document.getElementById('dialectic-synthesis');

  var states = [
    {
      label: 'Thesis',
      text: '“We know the world as it is.”',
      note: 'Everything arrives through the senses; the senses do not lie.',
      button: 'Raise the objection'
    },
    {
      label: 'Antithesis',
      text: '“But the senses deceive.”',
      note: 'Stick and shadow bend in water; dreams feel real. Perception needs checking.',
      button: 'Resolve the tension'
    }
  ];

  var current = 0;

  toggle.addEventListener('click', function () {
    current = current === 0 ? 1 : 0;
    var s = states[current];
    label.textContent = s.label;
    text.textContent = s.text;
    note.textContent = s.note;
    toggle.textContent = s.button;
    toggle.setAttribute('aria-pressed', String(current === 1));
    card.classList.toggle('is-antithesis', current === 1);
    synthesis.hidden = current === 0;
  });

  document.getElementById('year').textContent = new Date().getFullYear();
})();
