const state = {
  apiBaseUrl: '',
  editingId: null,
  movies: []
};

const elements = {
  apiBaseUrl: document.getElementById('apiBaseUrl'),
  saveApiUrl: document.getElementById('saveApiUrl'),
  movieForm: document.getElementById('movieForm'),
  cancelEdit: document.getElementById('cancelEdit'),
  formTitle: document.getElementById('formTitle'),
  statusMessage: document.getElementById('statusMessage'),
  moviesGrid: document.getElementById('moviesGrid'),
  searchInput: document.getElementById('searchInput'),
  refreshButton: document.getElementById('refreshButton'),
  themeToggle: document.querySelector('[data-theme-toggle]'),
  movieId: document.getElementById('movieId'),
  title: document.getElementById('title'),
  director: document.getElementById('director'),
  genre: document.getElementById('genre'),
  year: document.getElementById('year'),
  rating: document.getElementById('rating'),
  synopsis: document.getElementById('synopsis'),
  poster_url: document.getElementById('poster_url')
};

function setThemeToggleIcon(theme) {
  elements.themeToggle.innerHTML = theme === 'dark'
    ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>'
    : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"></circle><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"></path></svg>';
}

(function initTheme() {
  let theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', theme);
  setThemeToggleIcon(theme);
  elements.themeToggle.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    setThemeToggleIcon(theme);
  });
})();

function setStatus(message, isError = false) {
  elements.statusMessage.textContent = message;
  elements.statusMessage.style.color = isError ? 'var(--color-danger)' : 'var(--color-text-muted)';
}

function normalizeBaseUrl(url) {
  return url.replace(/\/$/, '');
}

async function request(path, options = {}) {
  if (!state.apiBaseUrl) {
    throw new Error('Defina a URL da API antes de continuar.');
  }

  const response = await fetch(`${state.apiBaseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Erro ao processar a solicitação.');
  }
  return data;
}

function buildCard(movie) {
  const poster = movie.poster_url
    ? `<img src="${movie.poster_url}" alt="Poster de ${movie.title}" loading="lazy">`
    : `<div class="poster-fallback">Sem poster</div>`;

  return `
    <article class="movie-card">
      <div class="poster">${poster}</div>
      <div class="movie-content">
        <div class="movie-title-row">
          <div>
            <h3>${movie.title}</h3>
            <p class="movie-meta">${movie.director}</p>
          </div>
          <span class="badge">${movie.rating.toFixed(1)}</span>
        </div>
        <p class="movie-meta">${movie.genre} • ${movie.year}</p>
        <p class="movie-synopsis">${movie.synopsis || 'Sem sinopse cadastrada.'}</p>
        <div class="movie-actions">
          <button class="btn btn-secondary" type="button" data-edit="${movie.id}">Editar</button>
          <button class="btn delete-btn" type="button" data-delete="${movie.id}">Excluir</button>
        </div>
      </div>
    </article>
  `;
}

function renderMovies(movies) {
  if (!movies.length) {
    elements.moviesGrid.innerHTML = '<div class="empty-state">Nenhum filme encontrado.</div>';
    return;
  }
  elements.moviesGrid.innerHTML = movies.map(buildCard).join('');
}

function resetForm() {
  state.editingId = null;
  elements.movieForm.reset();
  elements.movieId.value = '';
  elements.formTitle.textContent = 'Novo filme';
  elements.cancelEdit.classList.add('hidden');
}

function fillForm(movie) {
  state.editingId = movie.id;
  elements.movieId.value = movie.id;
  elements.title.value = movie.title;
  elements.director.value = movie.director;
  elements.genre.value = movie.genre;
  elements.year.value = movie.year;
  elements.rating.value = movie.rating;
  elements.synopsis.value = movie.synopsis || '';
  elements.poster_url.value = movie.poster_url || '';
  elements.formTitle.textContent = 'Editar filme';
  elements.cancelEdit.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function loadMovies() {
  try {
    setStatus('Carregando filmes...');
    const search = elements.searchInput.value.trim();
    const query = search ? `/movies?search=${encodeURIComponent(search)}` : '/movies';
    state.movies = await request(query);
    renderMovies(state.movies);
    setStatus(`${state.movies.length} filme(s) carregado(s).`);
  } catch (error) {
    renderMovies([]);
    setStatus(error.message, true);
  }
}

function getFormPayload() {
  return {
    title: elements.title.value.trim(),
    director: elements.director.value.trim(),
    genre: elements.genre.value.trim(),
    year: Number(elements.year.value),
    rating: Number(elements.rating.value),
    synopsis: elements.synopsis.value.trim(),
    poster_url: elements.poster_url.value.trim()
  };
}

elements.saveApiUrl.addEventListener('click', async () => {
  state.apiBaseUrl = normalizeBaseUrl(elements.apiBaseUrl.value.trim());
  if (!state.apiBaseUrl) {
    setStatus('Informe a URL da API.', true);
    return;
  }
  await loadMovies();
});

elements.movieForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  try {
    const payload = getFormPayload();
    const isEditing = Boolean(state.editingId);
    const path = isEditing ? `/movies/${state.editingId}` : '/movies';
    const method = isEditing ? 'PUT' : 'POST';

    await request(path, {
      method,
      body: JSON.stringify(payload)
    });

    resetForm();
    await loadMovies();
    setStatus(isEditing ? 'Filme atualizado com sucesso.' : 'Filme criado com sucesso.');
  } catch (error) {
    setStatus(error.message, true);
  }
});

elements.cancelEdit.addEventListener('click', resetForm);
elements.refreshButton.addEventListener('click', loadMovies);
elements.searchInput.addEventListener('input', () => {
  clearTimeout(window.searchTimer);
  window.searchTimer = setTimeout(loadMovies, 350);
});

elements.moviesGrid.addEventListener('click', async (event) => {
  const editId = event.target.getAttribute('data-edit');
  const deleteId = event.target.getAttribute('data-delete');

  if (editId) {
    const movie = state.movies.find(item => item.id === Number(editId));
    if (movie) {
      fillForm(movie);
    }
  }

  if (deleteId) {
    const confirmed = window.confirm('Deseja realmente excluir este filme?');
    if (!confirmed) {
      return;
    }

    try {
      await request(`/movies/${deleteId}`, { method: 'DELETE' });
      await loadMovies();
      setStatus('Filme removido com sucesso.');
    } catch (error) {
      setStatus(error.message, true);
    }
  }
});

resetForm();
renderMovies([]);
setStatus('Informe a URL da API para listar os filmes.');
