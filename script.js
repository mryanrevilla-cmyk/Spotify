document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const albumGrid = document.getElementById('album-grid');
    const songListBody = document.getElementById('song-list-body');
    const audioPlayer = document.getElementById('audio-player');
    const playPauseBtn = document.getElementById('play-pause-btn');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const shuffleBtn = document.getElementById('shuffle-btn');
    const repeatBtn = document.getElementById('repeat-btn');
    const progressBar = document.getElementById('progress-bar');
    const volumeBar = document.getElementById('volume-bar');
    const currentTimeEl = document.getElementById('current-time');
    const durationEl = document.getElementById('duration');
    const currentCover = document.getElementById('current-cover');
    const currentTitle = document.getElementById('current-title');
    const currentArtist = document.getElementById('current-artist');
    const searchInput = document.getElementById('search-input');
    const showAllBtn = document.getElementById('show-all-btn');
    const songsTitle = document.getElementById('songs-title');
    const homeNav = document.getElementById('home-nav');
    const searchNav = document.getElementById('search-nav');
    const libraryNav = document.getElementById('library-nav');
    const likedSongsNav = document.getElementById('liked-songs-nav');
    const createPlaylistBtn = document.getElementById('create-playlist-btn');
    const playlistList = document.getElementById('playlist-list');
    const mainHeartBtn = document.getElementById('main-heart-btn');

    // Modals
    const playlistModal = document.getElementById('playlist-modal');
    const playlistNameInput = document.getElementById('playlist-name-input');
    const confirmPlaylistBtn = document.getElementById('confirm-playlist');
    const cancelPlaylistBtn = document.getElementById('cancel-playlist');
    const addToPlaylistModal = document.getElementById('add-to-playlist-modal');
    const playlistOptions = document.getElementById('playlist-options');
    const closeAddModalBtn = document.getElementById('close-add-modal');

    // State
    let currentViewedPlaylistIndex = -1;
    let currentSongIndex = -1;
    let currentPlaylist = [];
    let isPlaying = false;
    let isShuffle = false;
    let repeatState = 0; // 0 = Off, 1 = Repeat Playlist, 2 = Repeat Track
    let playHistory = [];
    let likedSongs = JSON.parse(localStorage.getItem('likedSongs')) || [];
    let playlists = JSON.parse(localStorage.getItem('playlists')) || [];
    let currentSongToAdd = null;

    // Initialize
    function init() {
        currentPlaylist = [...songs];
        renderAlbums();
        renderSongs(currentPlaylist);
        renderPlaylists();
        setupEventListeners();
        audioPlayer.volume = volumeBar.value / 100;
    }

    // Render Albums
    function renderAlbums() {
        albumGrid.innerHTML = albums.map(album => `
            <div class="album-card" data-album-id="${album.id}">
                <img src="${album.cover}" alt="${album.title}">
                <h3>${album.title}</h3>
                <p>${album.artist}</p>
            </div>
        `).join('');
    }

    // Render Songs
    function renderSongs(playlist) {
        document.getElementById('songs-section').style.display = 'block';
        songListBody.innerHTML = playlist.map((song, index) => {
            const album = albums.find(a => a.id === song.albumId);
            const isLiked = likedSongs.includes(song.id);
            const isCustomPlaylist = currentViewedPlaylistIndex !== -1;

            return `
            <tr data-song-index="${index}" class="${currentSongIndex === index && currentPlaylist === playlist ? 'active-song' : ''}">
                <td>${index + 1}</td>
                <td class="song-title-cell">
                    <div class="song-title">${song.title}</div>
                </td>
                <td>${song.artist}</td>
                <td>${album ? album.title : 'Unknown Album'}</td>
                <td>${song.duration}</td>
                <td>
                    <i class="fa-heart ${isLiked ? 'fas liked' : 'far'} heart-icon" data-song-id="${song.id}"></i>
                    ${isCustomPlaylist
                    ? `<i class="fas fa-trash trash-icon" data-song-id="${song.id}" style="margin-left: 10px; color: var(--text-grey); cursor: pointer;" onmouseover="this.style.color='#ff4d4d'" onmouseout="this.style.color='var(--text-grey)'"></i>`
                    : `<i class="fas fa-plus plus-icon" data-song-id="${song.id}" style="margin-left: 10px;"></i>`
                }
                </td>
            </tr>
        `}).join('');
    }

    // Render Playlists in Sidebar
    function renderPlaylists() {
        // Clear existing custom playlists (keep static buttons)
        const customPlaylists = playlistList.querySelectorAll('.custom-playlist');
        customPlaylists.forEach(el => el.remove());

        playlists.forEach((pl, idx) => {
            const li = document.createElement('li');
            li.className = 'custom-playlist';
            li.innerHTML = `<i class="fas fa-music"></i> ${pl.name}`;
            li.onclick = () => showPlaylist(idx);
            playlistList.appendChild(li);
        });
    }

    function showPlaylist(idx) {
        currentViewedPlaylistIndex = idx;
        const pl = playlists[idx];
        currentPlaylist = songs.filter(s => pl.songIds.includes(s.id));
        songsTitle.innerText = pl.name;
        document.getElementById('albums-section').style.display = 'none';
        showAllBtn.style.display = 'block';
        renderSongs(currentPlaylist);
        currentSongIndex = -1;
    }

    // Play Song
    function playSong(index, isBack = false) {
        if (index < 0 || index >= currentPlaylist.length) return;

        if (!isBack && currentSongIndex !== -1) {
            playHistory.push(currentSongIndex);
        }

        currentSongIndex = index;
        const song = currentPlaylist[currentSongIndex];

        audioPlayer.src = song.url;
        currentCover.src = song.cover;
        currentTitle.innerText = song.title;
        currentArtist.innerText = song.artist;

        audioPlayer.play().catch(e => console.error("Playback failed:", e));
        isPlaying = true;
        updatePlayPauseIcon();
        updateHeartIcon();
        renderSongs(currentPlaylist);
    }

    function updateHeartIcon() {
        if (currentSongIndex === -1) return;
        const song = currentPlaylist[currentSongIndex];
        if (likedSongs.includes(song.id)) {
            mainHeartBtn.innerHTML = '<i class="fas fa-heart"></i>';
            mainHeartBtn.classList.add('liked');
        } else {
            mainHeartBtn.innerHTML = '<i class="far fa-heart"></i>';
            mainHeartBtn.classList.remove('liked');
        }
    }

    function toggleLike(songId) {
        const index = likedSongs.indexOf(songId);
        if (index === -1) {
            likedSongs.push(songId);
        } else {
            likedSongs.splice(index, 1);
        }
        localStorage.setItem('likedSongs', JSON.stringify(likedSongs));
        renderSongs(currentPlaylist);
        updateHeartIcon();
    }

    // Play/Pause Toggle
    function togglePlay() {
        if (currentSongIndex === -1) {
            playSong(0);
            return;
        }
        if (isPlaying) audioPlayer.pause();
        else audioPlayer.play();
        isPlaying = !isPlaying;
        updatePlayPauseIcon();
    }

    function updatePlayPauseIcon() {
        playPauseBtn.innerHTML = isPlaying ?
            '<i class="fas fa-pause-circle"></i>' :
            '<i class="fas fa-play-circle"></i>';
    }

    function playNext(autoEnded = false) {
        if (isShuffle) {
            if (currentPlaylist.length <= 1) {
                playSong(0);
                return;
            }
            let nextIndex;
            do {
                nextIndex = Math.floor(Math.random() * currentPlaylist.length);
            } while (nextIndex === currentSongIndex);
            playSong(nextIndex);
        } else {
            let nextIndex = currentSongIndex + 1;
            if (nextIndex >= currentPlaylist.length) {
                if (repeatState === 1 || !autoEnded) {
                    nextIndex = 0;
                    playSong(nextIndex);
                } else {
                    isPlaying = false;
                    updatePlayPauseIcon();
                    audioPlayer.currentTime = 0;
                }
            } else {
                playSong(nextIndex);
            }
        }
    }

    function playPrev() {
        if (audioPlayer.currentTime > 3) {
            audioPlayer.currentTime = 0;
            return;
        }

        if (isShuffle && playHistory.length > 0) {
            let prevIndex = playHistory.pop();
            playSong(prevIndex, true);
        } else {
            let prevIndex = currentSongIndex - 1;
            if (prevIndex < 0) prevIndex = currentPlaylist.length - 1;
            playSong(prevIndex);
        }
    }

    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    // Event Listeners
    function setupEventListeners() {
        playPauseBtn.addEventListener('click', togglePlay);
        nextBtn.addEventListener('click', playNext);
        prevBtn.addEventListener('click', playPrev);

        shuffleBtn.addEventListener('click', () => {
            isShuffle = !isShuffle;
            shuffleBtn.classList.toggle('active', isShuffle);
            if (!isShuffle) playHistory = []; // clear history when shuffle turns off
        });

        repeatBtn.style.position = 'relative'; // ensure '1' icon positions correctly
        repeatBtn.addEventListener('click', () => {
            repeatState = (repeatState + 1) % 3;
            if (repeatState === 0) {
                repeatBtn.classList.remove('active');
                repeatBtn.innerHTML = '<i class="fas fa-redo"></i>';
            } else if (repeatState === 1) {
                repeatBtn.classList.add('active');
                repeatBtn.innerHTML = '<i class="fas fa-redo"></i>';
            } else {
                repeatBtn.classList.add('active');
                repeatBtn.innerHTML = '<i class="fas fa-redo"></i><span style="font-size: 0.5rem; position: absolute; top: 0px; right: -5px; font-weight: bold;">1</span>';
            }
        });

        audioPlayer.addEventListener('timeupdate', () => {
            const progress = (audioPlayer.currentTime / audioPlayer.duration) * 100;
            progressBar.value = progress || 0;
            currentTimeEl.innerText = formatTime(audioPlayer.currentTime);
            if (!isNaN(audioPlayer.duration)) {
                durationEl.innerText = formatTime(audioPlayer.duration);
            }
        });

        progressBar.addEventListener('input', () => {
            const time = (progressBar.value / 100) * audioPlayer.duration;
            audioPlayer.currentTime = time;
        });

        volumeBar.addEventListener('input', () => {
            audioPlayer.volume = volumeBar.value / 100;
        });

        audioPlayer.addEventListener('ended', () => {
            if (repeatState === 2) {
                audioPlayer.currentTime = 0;
                audioPlayer.play();
            } else {
                playNext(true); // Flag that this was an automatic transition
            }
        });

        mainHeartBtn.addEventListener('click', () => {
            if (currentSongIndex !== -1) {
                toggleLike(currentPlaylist[currentSongIndex].id);
            }
        });

        searchInput.addEventListener('input', (e) => {
            currentViewedPlaylistIndex = -1;
            const query = e.target.value.toLowerCase();
            currentPlaylist = songs.filter(s =>
                s.title.toLowerCase().includes(query) ||
                s.artist.toLowerCase().includes(query)
            );
            songsTitle.innerText = query ? `Search results for "${query}"` : 'All Songs';
            document.getElementById('albums-section').style.display = query ? 'none' : 'block';
            showAllBtn.style.display = query ? 'block' : 'none';
            renderSongs(currentPlaylist);
            currentSongIndex = -1;
        });

        showAllBtn.addEventListener('click', () => {
            currentViewedPlaylistIndex = -1;
            currentPlaylist = [...songs];
            songsTitle.innerText = 'All Songs';
            document.getElementById('albums-section').style.display = 'block';
            showAllBtn.style.display = 'none';
            searchInput.value = '';
            renderSongs(currentPlaylist);
            currentSongIndex = -1;
        });

        albumGrid.addEventListener('click', (e) => {
            currentViewedPlaylistIndex = -1;
            const card = e.target.closest('.album-card');
            if (card) {
                const albumId = parseInt(card.dataset.albumId, 10);
                const album = albums.find(a => a.id === albumId);
                currentPlaylist = songs.filter(s => s.albumId === albumId);
                songsTitle.innerText = `Songs from ${album.title}`;
                document.getElementById('albums-section').style.display = 'none';
                showAllBtn.style.display = 'block';
                renderSongs(currentPlaylist);
                currentSongIndex = -1;
            }
        });

        songListBody.addEventListener('click', (e) => {
            const row = e.target.closest('tr');
            const heart = e.target.closest('.heart-icon');
            const plus = e.target.closest('.plus-icon');
            const trash = e.target.closest('.trash-icon');

            if (heart) {
                toggleLike(parseInt(heart.dataset.songId, 10));
            } else if (plus) {
                currentSongToAdd = parseInt(plus.dataset.songId, 10);
                showAddToPlaylistModal();
            } else if (trash) {
                const songIdToRemove = parseInt(trash.dataset.songId, 10);
                removeSongFromPlaylist(songIdToRemove);
            } else if (row) {
                const index = parseInt(row.dataset.songIndex, 10);
                playSong(index);
            }
        });

        homeNav.addEventListener('click', (e) => {
            e.preventDefault();
            showAllBtn.click();
        });

        searchNav.addEventListener('click', (e) => {
            e.preventDefault();
            searchInput.focus();
            document.querySelector('.main-content').scrollTop = 0;
        });

        libraryNav.addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('albums-section').style.display = 'block';
            document.getElementById('songs-section').style.display = 'none';
            document.querySelector('.main-content').scrollTop = 0;
        });

        likedSongsNav.addEventListener('click', (e) => {
            e.preventDefault();
            currentViewedPlaylistIndex = -1;
            currentPlaylist = songs.filter(s => likedSongs.includes(s.id));
            songsTitle.innerText = 'Liked Songs';
            document.getElementById('albums-section').style.display = 'none';
            showAllBtn.style.display = 'block';
            renderSongs(currentPlaylist);
            currentSongIndex = -1;
        });

        // Playlist Management
        createPlaylistBtn.onclick = () => playlistModal.style.display = 'block';
        cancelPlaylistBtn.onclick = () => playlistModal.style.display = 'none';
        confirmPlaylistBtn.onclick = () => {
            const name = playlistNameInput.value.trim();
            if (name) {
                playlists.push({ name, songIds: [] });
                localStorage.setItem('playlists', JSON.stringify(playlists));
                renderPlaylists();
                playlistNameInput.value = '';
                playlistModal.style.display = 'none';
            }
        };

        closeAddModalBtn.onclick = () => addToPlaylistModal.style.display = 'none';

        playlistOptions.addEventListener('click', (e) => {
            const option = e.target.closest('.playlist-option');
            if (option) {
                const idx = parseInt(option.dataset.idx, 10);
                if (!playlists[idx].songIds.includes(currentSongToAdd)) {
                    playlists[idx].songIds.push(currentSongToAdd);
                    localStorage.setItem('playlists', JSON.stringify(playlists));
                    alert("Added to playlist!");
                } else {
                    alert("Already in playlist!");
                }
                addToPlaylistModal.style.display = 'none';
            }
        });
    }

    function showAddToPlaylistModal() {
        if (playlists.length === 0) {
            alert("Create a playlist first!");
            return;
        }
        playlistOptions.innerHTML = playlists.map((pl, idx) => `
            <div class="playlist-option" data-idx="${idx}">${pl.name}</div>
        `).join('');
        addToPlaylistModal.style.display = 'block';
    }

    function removeSongFromPlaylist(songId) {
        if (currentViewedPlaylistIndex === -1) return;

        const pl = playlists[currentViewedPlaylistIndex];
        const songIdx = pl.songIds.indexOf(songId);
        if (songIdx !== -1) {
            pl.songIds.splice(songIdx, 1);
            localStorage.setItem('playlists', JSON.stringify(playlists));
            currentPlaylist = songs.filter(s => pl.songIds.includes(s.id));
            renderSongs(currentPlaylist);
        }
    }

    init();
});