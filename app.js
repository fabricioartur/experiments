document.addEventListener('DOMContentLoaded', () => {
  // ==========================================
  // 1. TAB ROUTER CONTROLLER
  // ==========================================
  const navButtons = document.querySelectorAll('.nav-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');
  let activeTab = 'physics';

  navButtons.forEach(button => {
    button.addEventListener('click', () => {
      const targetTab = button.getAttribute('data-tab');
      if (targetTab === activeTab) return;

      activeTab = targetTab;

      // Update Navigation Buttons States
      navButtons.forEach(btn => {
        btn.classList.remove('active');
        btn.setAttribute('aria-selected', 'false');
      });
      button.classList.add('active');
      button.setAttribute('aria-selected', 'true');

      // Update Tab Panels Visibility
      tabPanels.forEach(panel => {
        if (panel.getAttribute('id') === `${targetTab}-panel`) {
          panel.classList.add('active');
        } else {
          panel.classList.remove('active');
        }
      });

      // Specific Tab Event Triggers
      if (activeTab === 'physics') {
        resizeCanvas();
        if (!physicsAnimId) physicsLoop();
      } else {
        cancelAnimationFrame(physicsAnimId);
        physicsAnimId = null;
      }
    });
  });


  // ==========================================
  // 2. PARTICLE PHYSICS ENGINE
  // ==========================================
  const canvas = document.getElementById('physics-canvas');
  const ctx = canvas.getContext('2d');
  const canvasWrapper = canvas.parentElement;

  const sliderCount = document.getElementById('slider-count');
  const sliderSpeed = document.getElementById('slider-speed');
  const sliderGravity = document.getElementById('slider-gravity');

  const valCount = document.getElementById('val-count');
  const valSpeed = document.getElementById('val-speed');
  const valGravity = document.getElementById('val-gravity');

  let particles = [];
  let physicsAnimId = null;
  let maxSpeed = parseFloat(sliderSpeed.value);
  let gravityFactor = parseFloat(sliderGravity.value);

  // Mouse space tracker
  const mouse = { x: null, y: null, radius: 140, active: false };

  function resizeCanvas() {
    canvas.width = canvasWrapper.clientWidth;
    canvas.height = canvasWrapper.clientHeight;
  }

  // Setup canvas size
  resizeCanvas();
  window.addEventListener('resize', () => {
    if (activeTab === 'physics') resizeCanvas();
  });

  // Track mouse movements in canvas boundaries
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.active = true;
  });

  canvas.addEventListener('mouseleave', () => {
    mouse.active = false;
  });

  // Particle constructor
  class Particle {
    constructor() {
      this.reset(true);
    }

    reset(initial = false) {
      this.radius = Math.random() * 4 + 2;
      this.x = Math.random() * (canvas.width - this.radius * 2) + this.radius;
      this.y = initial ? Math.random() * (canvas.height - this.radius * 2) + this.radius : -this.radius;
      this.vx = (Math.random() - 0.5) * maxSpeed;
      this.vy = initial ? (Math.random() - 0.5) * maxSpeed : Math.random() * maxSpeed;
      this.color = `hsl(${Math.random() * 40 + 180}, 70%, 55%)`; // Hues of Teal/Cyan
    }

    update() {
      // Elastic boundaries collisions
      if (this.x - this.radius <= 0 || this.x + this.radius >= canvas.width) {
        this.vx *= -0.95;
        this.x = this.x - this.radius <= 0 ? this.radius : canvas.width - this.radius;
      }
      if (this.y - this.radius <= 0 || this.y + this.radius >= canvas.height) {
        this.vy *= -0.95;
        this.y = this.y - this.radius <= 0 ? this.radius : canvas.height - this.radius;
      }

      // Gravitational attraction vector calculation towards mouse
      if (mouse.active && mouse.x !== null && mouse.y !== null) {
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        const distance = Math.hypot(dx, dy);

        if (distance < mouse.radius) {
          const force = (mouse.radius - distance) / mouse.radius;
          const accel = force * gravityFactor * 0.15;
          this.vx += (dx / distance) * accel;
          this.vy += (dy / distance) * accel;
        }
      }

      // Limit speed
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > maxSpeed * 2) {
        this.vx = (this.vx / speed) * maxSpeed * 2;
        this.vy = (this.vy / speed) * maxSpeed * 2;
      }

      this.x += this.vx;
      this.y += this.vy;
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = this.color;
      ctx.fill();
      ctx.shadowBlur = 0; // Reset shadow for performance
    }
  }

  // Generate particle stack
  function initParticles(count) {
    particles = [];
    for (let i = 0; i < count; i++) {
      particles.push(new Particle());
    }
  }

  // Animation Loop
  function physicsLoop() {
    ctx.fillStyle = 'rgba(6, 9, 14, 0.3)'; // Trailing motion blur
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    particles.forEach(p => {
      p.update();
      p.draw();
    });

    physicsAnimId = requestAnimationFrame(physicsLoop);
  }

  // Sliders input hooks
  sliderCount.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    valCount.textContent = val;
    initParticles(val);
  });

  sliderSpeed.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    valSpeed.textContent = val.toFixed(1);
    maxSpeed = val;
    particles.forEach(p => {
      p.vx = (p.vx > 0 ? 1 : -1) * Math.random() * maxSpeed;
      p.vy = (p.vy > 0 ? 1 : -1) * Math.random() * maxSpeed;
    });
  });

  sliderGravity.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    valGravity.textContent = val.toFixed(1);
    gravityFactor = val;
  });

  // Init particles
  initParticles(parseInt(sliderCount.value));
  physicsLoop();


  // ==========================================
  // 3. DRAG & DROP KANBAN BOARD
  // ==========================================
  const columns = document.querySelectorAll('.kanban-column');
  const forms = {
    todo: document.getElementById('form-todo'),
    progress: document.getElementById('form-progress'),
    done: document.getElementById('form-done')
  };
  const lists = {
    todo: document.getElementById('list-todo'),
    progress: document.getElementById('list-progress'),
    done: document.getElementById('list-done')
  };
  const counts = {
    todo: document.getElementById('count-todo'),
    progress: document.getElementById('count-progress'),
    done: document.getElementById('count-done')
  };

  // LocalStorage tasks state
  let tasks = JSON.parse(localStorage.getItem('kanban_tasks')) || [
    { id: 't1', text: 'Estudar conceitos de Web Workers em JS', status: 'todo' },
    { id: 't2', text: 'Criar documentação do codex-excalidraw-skill', status: 'progress' },
    { id: 't3', text: 'Configurar domínio experiments.js.org', status: 'done' }
  ];

  function saveTasks() {
    localStorage.setItem('kanban_tasks', JSON.stringify(tasks));
  }

  function renderKanban() {
    // Clear lists
    Object.keys(lists).forEach(key => {
      lists[key].innerHTML = '';
    });

    // Populate lists
    tasks.forEach(task => {
      const card = createTaskCard(task);
      if (lists[task.status]) {
        lists[task.status].appendChild(card);
      }
    });

    // Update headers task counters
    Object.keys(counts).forEach(key => {
      const filtered = tasks.filter(t => t.status === key);
      counts[key].textContent = filtered.length;
    });
  }

  function createTaskCard(task) {
    const card = document.createElement('div');
    card.className = 'task-card';
    card.setAttribute('draggable', 'true');
    card.setAttribute('id', task.id);

    const text = document.createElement('p');
    text.className = 'task-text';
    text.textContent = task.text;
    card.appendChild(text);

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'task-delete';
    deleteBtn.innerHTML = '&times;';
    deleteBtn.setAttribute('aria-label', 'Delete task');
    deleteBtn.addEventListener('click', () => deleteTask(task.id));
    card.appendChild(deleteBtn);

    // Native Drag events binding
    card.addEventListener('dragstart', (e) => {
      card.classList.add('dragging');
      e.dataTransfer.setData('text/plain', task.id);
    });

    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
    });

    return card;
  }

  function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderKanban();
  }

  // Setup column drag over event handlers
  columns.forEach(column => {
    column.addEventListener('dragover', (e) => {
      e.preventDefault();
      column.classList.add('dragover');
    });

    column.addEventListener('dragleave', () => {
      column.classList.remove('dragover');
    });

    column.addEventListener('drop', (e) => {
      e.preventDefault();
      column.classList.remove('dragover');
      const taskId = e.dataTransfer.getData('text/plain');
      const status = column.getAttribute('data-status');

      // Update status
      const targetTask = tasks.find(t => t.id === taskId);
      if (targetTask) {
        targetTask.status = status;
        saveTasks();
        renderKanban();
      }
    });
  });

  // Setup form submission listeners
  Object.keys(forms).forEach(key => {
    forms[key].addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById(`input-${key}`);
      const text = input.value.trim();
      if (text === '') return;

      const newTask = {
        id: 'task_' + Date.now(),
        text: text,
        status: key
      };

      tasks.push(newTask);
      saveTasks();
      renderKanban();
      input.value = '';
    });
  });

  // Initial render
  renderKanban();


  // ==========================================
  // 4. ALGORITHM VISUALIZER
  // ==========================================
  const chartArea = document.getElementById('visualizer-chart');
  const btnGenerate = document.getElementById('btn-generate');
  const btnBubble = document.getElementById('btn-bubble');
  const btnSelection = document.getElementById('btn-selection');
  const sliderSpeedVis = document.getElementById('slider-speed-visualizer');
  const valSpeedVis = document.getElementById('val-speed-visualizer');

  let array = [];
  const arraySize = 35;
  let sortSpeed = parseInt(sliderSpeedVis.value);
  let isSorting = false;

  function generateArray() {
    array = [];
    chartArea.innerHTML = '';
    for (let i = 0; i < arraySize; i++) {
      array.push(Math.floor(Math.random() * 210) + 20); // random values between 20px and 230px
    }
    renderArray();
  }

  function renderArray() {
    chartArea.innerHTML = '';
    array.forEach(val => {
      const bar = document.createElement('div');
      bar.className = 'array-bar';
      bar.style.height = `${val}px`;
      chartArea.appendChild(bar);
    });
  }

  function toggleButtons(disabled) {
    btnGenerate.disabled = disabled;
    btnBubble.disabled = disabled;
    btnSelection.disabled = disabled;
  }

  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  // Bubble Sort Algorithm Implementation
  async function bubbleSort() {
    isSorting = true;
    toggleButtons(true);
    const bars = chartArea.children;

    for (let i = 0; i < array.length - 1; i++) {
      for (let j = 0; j < array.length - i - 1; j++) {
        if (!isSorting) return; // Terminate if tab changed or reset

        // Highlight compared elements
        bars[j].classList.add('compare');
        bars[j+1].classList.add('compare');
        await sleep(sortSpeed);

        if (array[j] > array[j+1]) {
          // Swap values
          let temp = array[j];
          array[j] = array[j+1];
          array[j+1] = temp;

          // Swap heights in DOM
          bars[j].style.height = `${array[j]}px`;
          bars[j+1].style.height = `${array[j+1]}px`;
        }

        // Remove highlight
        bars[j].classList.remove('compare');
        bars[j+1].classList.remove('compare');
      }
      // Highlight sorted element
      bars[array.length - i - 1].classList.add('sorted');
    }
    bars[0].classList.add('sorted');
    toggleButtons(false);
    isSorting = false;
  }

  // Selection Sort Algorithm Implementation
  async function selectionSort() {
    isSorting = true;
    toggleButtons(true);
    const bars = chartArea.children;

    for (let i = 0; i < array.length; i++) {
      let minIdx = i;
      bars[i].classList.add('compare');

      for (let j = i + 1; j < array.length; j++) {
        if (!isSorting) return;
        
        bars[j].classList.add('compare');
        await sleep(sortSpeed);

        if (array[j] < array[minIdx]) {
          if (minIdx !== i) bars[minIdx].classList.remove('compare');
          minIdx = j;
        } else {
          bars[j].classList.remove('compare');
        }
      }

      if (minIdx !== i) {
        // Swap values
        let temp = array[i];
        array[i] = array[minIdx];
        array[minIdx] = temp;

        // Swap heights in DOM
        bars[i].style.height = `${array[i]}px`;
        bars[minIdx].style.height = `${array[minIdx]}px`;
      }

      // Reset styles and mark index as sorted
      bars[minIdx].classList.remove('compare');
      bars[i].classList.remove('compare');
      bars[i].classList.add('sorted');
    }
    toggleButtons(false);
    isSorting = false;
  }

  // Speed slider events
  sliderSpeedVis.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    valSpeedVis.textContent = `${val}ms`;
    sortSpeed = val;
  });

  // Action bindings
  btnGenerate.addEventListener('click', generateArray);
  btnBubble.addEventListener('click', bubbleSort);
  btnSelection.addEventListener('click', selectionSort);

  // Generate first array on load
  generateArray();

  // Reset sorting if tab changed to avoid canvas/bar conflicts
  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      if (isSorting) {
        isSorting = false;
        generateArray();
        toggleButtons(false);
      }
    });
  });
});
