/* =============================================
   THE ARCHIVE — CINEMA SITE — script.js
   ============================================= */

/* ── 1. SHUTTER TRANSITION (página → página) ── */
function shutterNavigate(url) {
  const shutter = document.getElementById('shutter');
  shutter.classList.add('active');
  setTimeout(() => { window.location.href = url; }, 350);
}

// Intercepta todos os links internos para aplicar o efeito shutter
document.querySelectorAll('a[href]').forEach(link => {
  const href = link.getAttribute('href');
  if (href && !href.startsWith('http') && !href.startsWith('#') && !href.startsWith('mailto')) {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      shutterNavigate(href);
    });
  }
});

/* ── 2. SISTEMA DE AVALIAÇÃO COM ESTRELAS ── */
function seedRatings(movieId) {
  const seeds = {
    1: { 1: 3, 2: 5, 3: 12, 4: 28, 5: 22 },
    2: { 1: 2, 2: 4, 3: 9,  4: 35, 5: 50 },
    3: { 1: 4, 2: 6, 3: 14, 4: 30, 5: 20 },
  };
  return seeds[movieId] || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
}

function loadData(movieId) {
  const key = 'rating_' + movieId;
  const saved = localStorage.getItem(key);
  if (saved) return JSON.parse(saved);
  const ratings = seedRatings(movieId);
  return { userRating: 0, ratings };
}

function saveData(movieId, data) {
  localStorage.setItem('rating_' + movieId, JSON.stringify(data));
}

function totalVotes(ratings) {
  return Object.values(ratings).reduce((a, b) => a + b, 0);
}

function avgRating(ratings) {
  const total = totalVotes(ratings);
  if (!total) return '0.0';
  const sum = Object.entries(ratings).reduce((s, [star, count]) => s + Number(star) * count, 0);
  return (sum / total).toFixed(1);
}

function renderBreakdown(breakdownEl, ratings) {
  const total = totalVotes(ratings);
  breakdownEl.innerHTML = '';
  [5, 4, 3, 2, 1].forEach(star => {
    const count = ratings[star] || 0;
    const pct = total > 0 ? (count / total) * 100 : 0;
    const row = document.createElement('div');
    row.className = 'bar-row';
    row.innerHTML = `
      <span class="bar-label">${star}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      <span class="bar-count">${count}</span>
    `;
    breakdownEl.appendChild(row);
  });
}

function initStarRating(widget) {
  const movieId = Number(widget.dataset.movie);
  const stars = widget.querySelectorAll('.star');
  const ratingInfo = widget.querySelector('.rating-info');
  const toggleBtn = widget.querySelector('.breakdown-toggle');
  const breakdownEl = widget.querySelector('.breakdown');

  let data = loadData(movieId);

  function updateDisplay() {
    const avg = avgRating(data.ratings);
    const total = totalVotes(data.ratings);
    ratingInfo.textContent = `${avg} (${total} votos)`;

    // Update star colors
    stars.forEach(s => {
      const val = Number(s.dataset.value);
      s.classList.toggle('active', val <= data.userRating);
    });

    // User note
    let noteEl = widget.querySelector('.user-note');
    if (data.userRating > 0) {
      if (!noteEl) {
        noteEl = document.createElement('span');
        noteEl.className = 'user-note';
        widget.appendChild(noteEl);
      }
      noteEl.textContent = `Sua nota: ${data.userRating} ${data.userRating === 1 ? 'estrela' : 'estrelas'}`;
    } else if (noteEl) {
      noteEl.remove();
    }

    // Re-render breakdown if visible
    if (!breakdownEl.classList.contains('hidden')) {
      renderBreakdown(breakdownEl, data.ratings);
    }
  }

  // Hover effect
  stars.forEach(star => {
    const val = Number(star.dataset.value);

    star.addEventListener('mouseenter', () => {
      stars.forEach(s => {
        s.style.color = Number(s.dataset.value) <= val ? 'var(--crimson)' : '#444';
      });
    });

    star.addEventListener('mouseleave', () => {
      stars.forEach(s => {
        s.style.color = Number(s.dataset.value) <= data.userRating ? 'var(--crimson)' : '#444';
      });
    });

    star.addEventListener('click', (e) => {
      e.stopPropagation();
      if (data.userRating === val) return;

      // Remove previous vote, add new one
      if (data.userRating > 0) {
        data.ratings[data.userRating] = Math.max(0, (data.ratings[data.userRating] || 1) - 1);
      }
      data.ratings[val] = (data.ratings[val] || 0) + 1;
      data.userRating = val;
      saveData(movieId, data);
      updateDisplay();
    });
  });

  // Breakdown toggle
  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = breakdownEl.classList.contains('hidden');
    breakdownEl.classList.toggle('hidden', !isHidden);
    toggleBtn.textContent = isHidden ? 'Fechar' : 'Ver';
    if (isHidden) renderBreakdown(breakdownEl, data.ratings);
  });

  updateDisplay();
}

// Init all star rating widgets on page
