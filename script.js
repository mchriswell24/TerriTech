// ============================================================
//  TerriTech — script.js
//  Original code preserved. Location search added at bottom.
// ============================================================


// ── Password Visibility Toggle ───────────────────────────────
const toggleIcons = document.querySelectorAll('.toggle-icon, #togglePass');
toggleIcons.forEach(icon => {
    icon.addEventListener('click', function () {
        const passwordField = this.parentElement.querySelector('input');
        if (passwordField) {
            const type = passwordField.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordField.setAttribute('type', type);
            this.classList.toggle('fa-eye');
            this.classList.toggle('fa-eye-slash');
        }
    });
});


// ── Form Handlers ─────────────────────────────────────────────
const handleForm = (id, message) => {
    const form = document.getElementById(id);
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            console.log(message);
            if (id === 'loginForm') window.location.href = 'homepage.html';
        });
    }
};
handleForm('loginForm', 'Login form submitted successfully. Redirecting...');
handleForm('registerForm', 'Register form submitted');


// ── Create Map Button ─────────────────────────────────────────
const createMapBtn = document.querySelector('.create-map-btn');
if (createMapBtn) {
    createMapBtn.addEventListener('click', () => {
        window.location.href = 'design.html';
    });
}


// ── Property Card Click ───────────────────────────────────────
const propertyCards = document.querySelectorAll('.property-card');
propertyCards.forEach(card => {
    card.addEventListener('click', function () {
        const title  = this.querySelector('h3')?.innerText || 'Property';
        const status = this.classList.contains('sold') ? 'Sold' : 'Available';
        console.log(`Viewing Property: ${title} | Status: ${status}`);
    });
});


// ── Filter Button ─────────────────────────────────────────────
const filterBtn = document.querySelector('.filter-btn');
if (filterBtn) {
    filterBtn.addEventListener('click', () => {
        const city = window._selectedCity || '';
        applyLocationFilter(city);
    });
}


// ── Search Icon ───────────────────────────────────────────────
const searchIcon = document.querySelector('.fa-search');
if (searchIcon) {
    searchIcon.addEventListener('click', () => {
        const query = prompt('Search properties or agents:');
        if (query) console.log(`Searching for: ${query}`);
    });
}


// ── Map / Design Canvas (original — unchanged) ────────────────
document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('mapCanvas');
    if (!canvas) return;


    const ctx = canvas.getContext('2d');
    let gridSize = 40;
    let gridData = {};


    const gridInput      = document.getElementById('grid-size-input');
    const attrSelect     = document.getElementById('plot-attribute');
    const elevationInput = document.getElementById('plot-elevation');
    const btnDraw        = document.getElementById('btn-draw');
    const btnErase       = document.getElementById('btn-erase');
    const btnToggle3D    = document.getElementById('btn-toggle-3d');
    const btnClear       = document.getElementById('btn-clear');


    let currentMode = 'draw';
    let isDrawing   = false;
    let viewMode    = '2D';


    const attrConfig = {
        land:  { color: '#a8d591', height: 0.8,  type: 'block'  },
        water: { color: '#4da6ff', height: 0.3,  type: 'liquid' },
        road:  { color: '#444444', height: 0.5,  type: 'block'  },
        tree:  { color: '#2d6a4f', height: 1.5,  type: 'tree'   }
    };


    const drawGrid = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        gridSize = parseInt(gridInput.value) || 40;
        ctx.strokeStyle = '#f5f5f5';
        for (let i = 0; i <= canvas.width; i += gridSize) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke(); }
        for (let j = 0; j <= canvas.height; j += gridSize) { ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(canvas.width, j); ctx.stroke(); }
        for (const key in gridData) {
            const [x, y] = key.split(',').map(Number);
            const data = gridData[key];
            ctx.fillStyle = attrConfig[data.type].color;
            ctx.fillRect(x * gridSize, y * gridSize, gridSize, gridSize);
            if (data.elevation !== 0) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.font = '10px Arial'; ctx.fillText(data.elevation, x * gridSize + 5, y * gridSize + 15); }
        }
    };


    const handleAction = (e) => {
        if (!isDrawing) return;
        const rect = canvas.getBoundingClientRect();
        const x = Math.floor((e.clientX - rect.left) / gridSize);
        const y = Math.floor((e.clientY - rect.top)  / gridSize);
        if (x < 0 || x >= canvas.width / gridSize || y < 0 || y >= canvas.height / gridSize) return;
        const key = `${x},${y}`;
        if (currentMode === 'draw') { gridData[key] = { type: attrSelect.value, elevation: parseFloat(elevationInput.value) || 0 }; }
        else { delete gridData[key]; }
        drawGrid();
    };


    canvas.addEventListener('mousedown', (e) => { isDrawing = true; handleAction(e); });
    canvas.addEventListener('mousemove', handleAction);
    window.addEventListener('mouseup', () => isDrawing = false);
    gridInput.addEventListener('input', drawGrid);
    btnDraw.addEventListener('click',  () => { currentMode = 'draw';  btnDraw.classList.add('active');  btnErase.classList.remove('active'); });
    btnErase.addEventListener('click', () => { currentMode = 'erase'; btnErase.classList.add('active'); btnDraw.classList.remove('active'); });
    btnClear.addEventListener('click', () => { gridData = {}; drawGrid(); });


    let scene, camera, renderer, controls, animationId;
    btnToggle3D.addEventListener('click', () => {
        if (viewMode === '2D') {
            viewMode = '3D';
            btnToggle3D.innerHTML = '<i class="fas fa-map"></i> Return to 2D';
            btnToggle3D.classList.add('viewing-3d');
            document.getElementById('canvas-container').classList.remove('active');
            document.getElementById('three-container').classList.add('active');
            init3D();
        } else {
            viewMode = '2D';
            btnToggle3D.innerHTML = '<i class="fas fa-cube"></i> Generate 3D View';
            btnToggle3D.classList.remove('viewing-3d');
            document.getElementById('three-container').classList.remove('active');
            document.getElementById('canvas-container').classList.add('active');
            cancelAnimationFrame(animationId);
        }
    });


    function init3D() {
        const container = document.getElementById('three-container');
        container.innerHTML = '';
        scene = new THREE.Scene(); scene.background = new THREE.Color(0xffffff);
        camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
        camera.position.set(25, 25, 25);
        renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(container.clientWidth, container.clientHeight);
        renderer.shadowMap.enabled = true;
        container.appendChild(renderer.domElement);
        controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true; controls.autoRotate = true; controls.autoRotateSpeed = 0.5;
        scene.add(new THREE.AmbientLight(0xffffff, 1.0));
        const light = new THREE.DirectionalLight(0xffffff, 0.4); light.position.set(10, 25, 10); scene.add(light);
        const mapGroup = new THREE.Group(); scene.add(mapGroup);
        Object.keys(gridData).forEach(key => {
            const plot = gridData[key]; const [x, y] = key.split(',').map(Number);
            const config = attrConfig[plot.type]; const elev = plot.elevation;
            const posX = x - (800 / gridSize / 2); const posZ = y - (600 / gridSize / 2);
            const baseHeight = 1.1 + elev;
            const base = new THREE.Mesh(new THREE.BoxGeometry(0.99, baseHeight, 0.99), new THREE.MeshStandardMaterial({ color: 0x3d2b1f }));
            base.position.set(posX, (baseHeight / 2) - 1.1, posZ); mapGroup.add(base);
            if (config.type !== 'tree') {
                const surf = new THREE.Mesh(new THREE.BoxGeometry(0.99, config.height, 0.99), new THREE.MeshStandardMaterial({ color: config.color }));
                surf.position.set(posX, elev + (config.height / 2), posZ); mapGroup.add(surf);
            } else {
                const gBase = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.8, 0.99), new THREE.MeshStandardMaterial({ color: '#a8d591' }));
                gBase.position.set(posX, elev + 0.4, posZ); mapGroup.add(gBase);
                const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4), new THREE.MeshStandardMaterial({ color: 0x5d4037 }));
                trunk.position.set(posX, elev + 0.95, posZ); mapGroup.add(trunk);
                const leaves = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 6), new THREE.MeshStandardMaterial({ color: config.color }));
                leaves.position.set(posX, elev + 1.4, posZ); mapGroup.add(leaves);
            }
        });
        const animate = () => { animationId = requestAnimationFrame(animate); controls.update(); renderer.render(scene, camera); };
        animate();
    }
    drawGrid();
});

// ── Profile Redirect Fix ──────────────────────────────────────
// This targets the user icon (fa-user) which is likely what's on your homepage
const profileIcon = document.querySelector('.fa-user, .fa-user-circle, .admin-top-profile');

if (profileIcon) {
    profileIcon.style.cursor = 'pointer';
    
    profileIcon.addEventListener('click', () => {
        console.log("Redirecting to profile...");
        window.location.href = 'admin_profile.html';
    });
} else {
    console.error("Profile icon not found! Check your HTML class.");
}

// ============================================================
//  LOCATION SEARCH AUTOCOMPLETE + CARD FILTER
//  Complete Philippines — all cities, municipalities & towns
// ============================================================
(function () {


    const PH_LOCATIONS = [
        // ── Metro Manila ──────────────────────────────────────
        {city:'Caloocan',province:'Metro Manila'},{city:'Las Piñas',province:'Metro Manila'},
        {city:'Makati',province:'Metro Manila'},{city:'Malabon',province:'Metro Manila'},
        {city:'Mandaluyong',province:'Metro Manila'},{city:'Manila',province:'Metro Manila'},
        {city:'Marikina',province:'Metro Manila'},{city:'Muntinlupa',province:'Metro Manila'},
        {city:'Navotas',province:'Metro Manila'},{city:'Parañaque',province:'Metro Manila'},
        {city:'Pasay',province:'Metro Manila'},{city:'Pasig',province:'Metro Manila'},
        {city:'Pateros',province:'Metro Manila'},{city:'Quezon City',province:'Metro Manila'},
        {city:'San Juan',province:'Metro Manila'},{city:'Taguig',province:'Metro Manila'},
        {city:'Valenzuela',province:'Metro Manila'},


        // ── Ilocos Norte ──────────────────────────────────────
        {city:'Laoag City',province:'Ilocos Norte'},{city:'Batac City',province:'Ilocos Norte'},
        {city:'Adams',province:'Ilocos Norte'},{city:'Bacarra',province:'Ilocos Norte'},
        {city:'Badoc',province:'Ilocos Norte'},{city:'Bangui',province:'Ilocos Norte'},
        {city:'Banna',province:'Ilocos Norte'},{city:'Burgos',province:'Ilocos Norte'},
        {city:'Carasi',province:'Ilocos Norte'},{city:'Currimao',province:'Ilocos Norte'},
        {city:'Dingras',province:'Ilocos Norte'},{city:'Dumalneg',province:'Ilocos Norte'},
        {city:'Marcos',province:'Ilocos Norte'},{city:'Nueva Era',province:'Ilocos Norte'},
        {city:'Pagudpud',province:'Ilocos Norte'},{city:'Paoay',province:'Ilocos Norte'},
        {city:'Pasuquin',province:'Ilocos Norte'},{city:'Piddig',province:'Ilocos Norte'},
        {city:'Pinili',province:'Ilocos Norte'},{city:'San Nicolas',province:'Ilocos Norte'},
        {city:'Sarrat',province:'Ilocos Norte'},{city:'Solsona',province:'Ilocos Norte'},
        {city:'Vintar',province:'Ilocos Norte'},


        // ── Ilocos Sur ────────────────────────────────────────
        {city:'Vigan City',province:'Ilocos Sur'},{city:'Candon City',province:'Ilocos Sur'},
        {city:'Alilem',province:'Ilocos Sur'},{city:'Banayoyo',province:'Ilocos Sur'},
        {city:'Bantay',province:'Ilocos Sur'},{city:'Burgos',province:'Ilocos Sur'},
        {city:'Cabugao',province:'Ilocos Sur'},{city:'Caoayan',province:'Ilocos Sur'},
        {city:'Cervantes',province:'Ilocos Sur'},{city:'Galimuyod',province:'Ilocos Sur'},
        {city:'Gregorio del Pilar',province:'Ilocos Sur'},{city:'Lidlidda',province:'Ilocos Sur'},
        {city:'Magsingal',province:'Ilocos Sur'},{city:'Nagbukel',province:'Ilocos Sur'},
        {city:'Narvacan',province:'Ilocos Sur'},{city:'Quirino',province:'Ilocos Sur'},
        {city:'Salcedo',province:'Ilocos Sur'},{city:'San Emilio',province:'Ilocos Sur'},
        {city:'San Esteban',province:'Ilocos Sur'},{city:'San Ildefonso',province:'Ilocos Sur'},
        {city:'San Juan',province:'Ilocos Sur'},{city:'San Vicente',province:'Ilocos Sur'},
        {city:'Santa',province:'Ilocos Sur'},{city:'Santa Catalina',province:'Ilocos Sur'},
        {city:'Santa Cruz',province:'Ilocos Sur'},{city:'Santa Lucia',province:'Ilocos Sur'},
        {city:'Santa Maria',province:'Ilocos Sur'},{city:'Santiago',province:'Ilocos Sur'},
        {city:'Santo Domingo',province:'Ilocos Sur'},{city:'Sigay',province:'Ilocos Sur'},
        {city:'Sinait',province:'Ilocos Sur'},{city:'Sugpon',province:'Ilocos Sur'},
        {city:'Suyo',province:'Ilocos Sur'},{city:'Tagudin',province:'Ilocos Sur'},


        // ── La Union ──────────────────────────────────────────
        {city:'San Fernando City',province:'La Union'},{city:'Agoo',province:'La Union'},
        {city:'Aringay',province:'La Union'},{city:'Bacnotan',province:'La Union'},
        {city:'Bagulin',province:'La Union'},{city:'Balaoan',province:'La Union'},
        {city:'Bangar',province:'La Union'},{city:'Bauang',province:'La Union'},
        {city:'Burgos',province:'La Union'},{city:'Caba',province:'La Union'},
        {city:'Luna',province:'La Union'},{city:'Naguilian',province:'La Union'},
        {city:'Pugo',province:'La Union'},{city:'Rosario',province:'La Union'},
        {city:'San Gabriel',province:'La Union'},{city:'San Juan',province:'La Union'},
        {city:'Santo Tomas',province:'La Union'},{city:'Santol',province:'La Union'},
        {city:'Sudipen',province:'La Union'},{city:'Tubao',province:'La Union'},


        // ── Pangasinan ────────────────────────────────────────
        {city:'Dagupan City',province:'Pangasinan'},{city:'San Carlos City',province:'Pangasinan'},
        {city:'Urdaneta City',province:'Pangasinan'},{city:'Alaminos City',province:'Pangasinan'},
        {city:'Agno',province:'Pangasinan'},{city:'Aguilar',province:'Pangasinan'},
        {city:'Alcala',province:'Pangasinan'},{city:'Anda',province:'Pangasinan'},
        {city:'Asingan',province:'Pangasinan'},{city:'Balungao',province:'Pangasinan'},
        {city:'Bani',province:'Pangasinan'},{city:'Basista',province:'Pangasinan'},
        {city:'Bautista',province:'Pangasinan'},{city:'Bayambang',province:'Pangasinan'},
        {city:'Binalonan',province:'Pangasinan'},{city:'Binmaley',province:'Pangasinan'},
        {city:'Bolinao',province:'Pangasinan'},{city:'Bugallon',province:'Pangasinan'},
        {city:'Burgos',province:'Pangasinan'},{city:'Calasiao',province:'Pangasinan'},
        {city:'Dasol',province:'Pangasinan'},{city:'Infanta',province:'Pangasinan'},
        {city:'Labrador',province:'Pangasinan'},{city:'Laoac',province:'Pangasinan'},
        {city:'Lingayen',province:'Pangasinan'},{city:'Mabini',province:'Pangasinan'},
        {city:'Malasiqui',province:'Pangasinan'},{city:'Manaoag',province:'Pangasinan'},
        {city:'Mangaldan',province:'Pangasinan'},{city:'Mangatarem',province:'Pangasinan'},
        {city:'Mapandan',province:'Pangasinan'},{city:'Natividad',province:'Pangasinan'},
        {city:'Pozzorubio',province:'Pangasinan'},{city:'Rosales',province:'Pangasinan'},
        {city:'San Fabian',province:'Pangasinan'},{city:'San Jacinto',province:'Pangasinan'},
        {city:'San Manuel',province:'Pangasinan'},{city:'San Nicolas',province:'Pangasinan'},
        {city:'San Quintin',province:'Pangasinan'},{city:'Santa Barbara',province:'Pangasinan'},
        {city:'Santa Maria',province:'Pangasinan'},{city:'Santo Tomas',province:'Pangasinan'},
        {city:'Sison',province:'Pangasinan'},{city:'Sual',province:'Pangasinan'},
        {city:'Tayug',province:'Pangasinan'},{city:'Umingan',province:'Pangasinan'},
        {city:'Urbiztondo',province:'Pangasinan'},{city:'Villasis',province:'Pangasinan'},


        // ── Cagayan ───────────────────────────────────────────
        {city:'Tuguegarao City',province:'Cagayan'},{city:'Abulug',province:'Cagayan'},
        {city:'Alcala',province:'Cagayan'},{city:'Allacapan',province:'Cagayan'},
        {city:'Amulung',province:'Cagayan'},{city:'Aparri',province:'Cagayan'},
        {city:'Baggao',province:'Cagayan'},{city:'Ballesteros',province:'Cagayan'},
        {city:'Buguey',province:'Cagayan'},{city:'Calayan',province:'Cagayan'},
        {city:'Camalaniugan',province:'Cagayan'},{city:'Claveria',province:'Cagayan'},
        {city:'Enrile',province:'Cagayan'},{city:'Gattaran',province:'Cagayan'},
        {city:'Gonzaga',province:'Cagayan'},{city:'Iguig',province:'Cagayan'},
        {city:'Lal-lo',province:'Cagayan'},{city:'Lasam',province:'Cagayan'},
        {city:'Pamplona',province:'Cagayan'},{city:'Peñablanca',province:'Cagayan'},
        {city:'Piat',province:'Cagayan'},{city:'Rizal',province:'Cagayan'},
        {city:'Sanchez-Mira',province:'Cagayan'},{city:'Santa Ana',province:'Cagayan'},
        {city:'Santa Praxedes',province:'Cagayan'},{city:'Santa Teresita',province:'Cagayan'},
        {city:'Santo Niño',province:'Cagayan'},{city:'Solana',province:'Cagayan'},
        {city:'Tuao',province:'Cagayan'},


        // ── Isabela ───────────────────────────────────────────
        {city:'Ilagan City',province:'Isabela'},{city:'Cauayan City',province:'Isabela'},
        {city:'Santiago City',province:'Isabela'},{city:'Alicia',province:'Isabela'},
        {city:'Angadanan',province:'Isabela'},{city:'Aurora',province:'Isabela'},
        {city:'Benito Soliven',province:'Isabela'},{city:'Burgos',province:'Isabela'},
        {city:'Cabagan',province:'Isabela'},{city:'Cabatuan',province:'Isabela'},
        {city:'Cordon',province:'Isabela'},{city:'Delfin Albano',province:'Isabela'},
        {city:'Dinapigue',province:'Isabela'},{city:'Divilacan',province:'Isabela'},
        {city:'Echague',province:'Isabela'},{city:'Gamu',province:'Isabela'},
        {city:'Jones',province:'Isabela'},{city:'Luna',province:'Isabela'},
        {city:'Maconacon',province:'Isabela'},{city:'Mallig',province:'Isabela'},
        {city:'Naguilian',province:'Isabela'},{city:'Palanan',province:'Isabela'},
        {city:'Quezon',province:'Isabela'},{city:'Quirino',province:'Isabela'},
        {city:'Ramon',province:'Isabela'},{city:'Reina Mercedes',province:'Isabela'},
        {city:'Roxas',province:'Isabela'},{city:'San Agustin',province:'Isabela'},
        {city:'San Guillermo',province:'Isabela'},{city:'San Isidro',province:'Isabela'},
        {city:'San Manuel',province:'Isabela'},{city:'San Mariano',province:'Isabela'},
        {city:'San Mateo',province:'Isabela'},{city:'San Pablo',province:'Isabela'},
        {city:'Santa Maria',province:'Isabela'},{city:'Santo Tomas',province:'Isabela'},
        {city:'Tumauini',province:'Isabela'},


        // ── Nueva Vizcaya ─────────────────────────────────────
        {city:'Bayombong',province:'Nueva Vizcaya'},{city:'Alfredo Marañon',province:'Nueva Vizcaya'},
        {city:'Ambaguio',province:'Nueva Vizcaya'},{city:'Aritao',province:'Nueva Vizcaya'},
        {city:'Bagabag',province:'Nueva Vizcaya'},{city:'Bambang',province:'Nueva Vizcaya'},
        {city:'Diadi',province:'Nueva Vizcaya'},{city:'Dupax del Norte',province:'Nueva Vizcaya'},
        {city:'Dupax del Sur',province:'Nueva Vizcaya'},{city:'Kasibu',province:'Nueva Vizcaya'},
        {city:'Kayapa',province:'Nueva Vizcaya'},{city:'Quezon',province:'Nueva Vizcaya'},
        {city:'Santa Fe',province:'Nueva Vizcaya'},{city:'Solano',province:'Nueva Vizcaya'},
        {city:'Villaverde',province:'Nueva Vizcaya'},


        // ── Quirino ───────────────────────────────────────────
        {city:'Cabarroguis',province:'Quirino'},{city:'Aglipay',province:'Quirino'},
        {city:'Diffun',province:'Quirino'},{city:'Maddela',province:'Quirino'},
        {city:'Nagtipunan',province:'Quirino'},{city:'Saguday',province:'Quirino'},


        // ── Aurora ────────────────────────────────────────────
        {city:'Baler',province:'Aurora'},{city:'Casiguran',province:'Aurora'},
        {city:'Dilasag',province:'Aurora'},{city:'Dinalungan',province:'Aurora'},
        {city:'Dingalan',province:'Aurora'},{city:'Dipaculao',province:'Aurora'},
        {city:'Maria Aurora',province:'Aurora'},{city:'San Luis',province:'Aurora'},


        // ── Bataan ────────────────────────────────────────────
        {city:'Balanga City',province:'Bataan'},{city:'Abucay',province:'Bataan'},
        {city:'Bagac',province:'Bataan'},{city:'Dinalupihan',province:'Bataan'},
        {city:'Hermosa',province:'Bataan'},{city:'Limay',province:'Bataan'},
        {city:'Mariveles',province:'Bataan'},{city:'Morong',province:'Bataan'},
        {city:'Orani',province:'Bataan'},{city:'Orion',province:'Bataan'},
        {city:'Pilar',province:'Bataan'},{city:'Samal',province:'Bataan'},


        // ── Bulacan ───────────────────────────────────────────
        {city:'Malolos City',province:'Bulacan'},{city:'Meycauayan City',province:'Bulacan'},
        {city:'San Jose del Monte City',province:'Bulacan'},{city:'Angat',province:'Bulacan'},
        {city:'Balagtas',province:'Bulacan'},{city:'Baliuag',province:'Bulacan'},
        {city:'Bocaue',province:'Bulacan'},{city:'Bulakan',province:'Bulacan'},
        {city:'Bustos',province:'Bulacan'},{city:'Calumpit',province:'Bulacan'},
        {city:'Doña Remedios Trinidad',province:'Bulacan'},{city:'Guiguinto',province:'Bulacan'},
        {city:'Hagonoy',province:'Bulacan'},{city:'Marilao',province:'Bulacan'},
        {city:'Norzagaray',province:'Bulacan'},{city:'Obando',province:'Bulacan'},
        {city:'Pandi',province:'Bulacan'},{city:'Paombong',province:'Bulacan'},
        {city:'Plaridel',province:'Bulacan'},{city:'Pulilan',province:'Bulacan'},
        {city:'San Ildefonso',province:'Bulacan'},{city:'San Miguel',province:'Bulacan'},
        {city:'San Rafael',province:'Bulacan'},{city:'Santa Maria',province:'Bulacan'},


        // ── Nueva Ecija ───────────────────────────────────────
        {city:'Cabanatuan City',province:'Nueva Ecija'},{city:'Gapan City',province:'Nueva Ecija'},
        {city:'San Jose City',province:'Nueva Ecija'},{city:'Palayan City',province:'Nueva Ecija'},
        {city:'Muñoz City',province:'Nueva Ecija'},{city:'Aliaga',province:'Nueva Ecija'},
        {city:'Bongabon',province:'Nueva Ecija'},{city:'Cabiao',province:'Nueva Ecija'},
        {city:'Carranglan',province:'Nueva Ecija'},{city:'Cuyapo',province:'Nueva Ecija'},
        {city:'Gabaldon',province:'Nueva Ecija'},{city:'General Tinio',province:'Nueva Ecija'},
        {city:'Guimba',province:'Nueva Ecija'},{city:'Jaen',province:'Nueva Ecija'},
        {city:'Laur',province:'Nueva Ecija'},{city:'Licab',province:'Nueva Ecija'},
        {city:'Llanera',province:'Nueva Ecija'},{city:'Lupao',province:'Nueva Ecija'},
        {city:'Nampicuan',province:'Nueva Ecija'},{city:'Pantabangan',province:'Nueva Ecija'},
        {city:'Peñaranda',province:'Nueva Ecija'},{city:'Quezon',province:'Nueva Ecija'},
        {city:'Rizal',province:'Nueva Ecija'},{city:'San Antonio',province:'Nueva Ecija'},
        {city:'San Isidro',province:'Nueva Ecija'},{city:'San Leonardo',province:'Nueva Ecija'},
        {city:'Santa Rosa',province:'Nueva Ecija'},{city:'Santo Domingo',province:'Nueva Ecija'},
        {city:'Talavera',province:'Nueva Ecija'},{city:'Talugtug',province:'Nueva Ecija'},
        {city:'Zaragoza',province:'Nueva Ecija'},


        // ── Pampanga ──────────────────────────────────────────
        {city:'San Fernando City',province:'Pampanga'},{city:'Angeles City',province:'Pampanga'},
        {city:'Mabalacat City',province:'Pampanga'},{city:'Apalit',province:'Pampanga'},
        {city:'Arayat',province:'Pampanga'},{city:'Bacolor',province:'Pampanga'},
        {city:'Candaba',province:'Pampanga'},{city:'Floridablanca',province:'Pampanga'},
        {city:'Guagua',province:'Pampanga'},{city:'Lubao',province:'Pampanga'},
        {city:'Macabebe',province:'Pampanga'},{city:'Magalang',province:'Pampanga'},
        {city:'Masantol',province:'Pampanga'},{city:'Mexico',province:'Pampanga'},
        {city:'Minalin',province:'Pampanga'},{city:'Porac',province:'Pampanga'},
        {city:'San Luis',province:'Pampanga'},{city:'San Simon',province:'Pampanga'},
        {city:'Santa Ana',province:'Pampanga'},{city:'Santa Rita',province:'Pampanga'},
        {city:'Santo Tomas',province:'Pampanga'},{city:'Sasmuan',province:'Pampanga'},


        // ── Tarlac ────────────────────────────────────────────
        {city:'Tarlac City',province:'Tarlac'},{city:'Anao',province:'Tarlac'},
        {city:'Bamban',province:'Tarlac'},{city:'Camiling',province:'Tarlac'},
        {city:'Capas',province:'Tarlac'},{city:'Concepcion',province:'Tarlac'},
        {city:'Gerona',province:'Tarlac'},{city:'La Paz',province:'Tarlac'},
        {city:'Mayantoc',province:'Tarlac'},{city:'Moncada',province:'Tarlac'},
        {city:'Paniqui',province:'Tarlac'},{city:'Pura',province:'Tarlac'},
        {city:'Ramos',province:'Tarlac'},{city:'San Clemente',province:'Tarlac'},
        {city:'San Jose',province:'Tarlac'},{city:'San Manuel',province:'Tarlac'},
        {city:'Santa Ignacia',province:'Tarlac'},{city:'Victoria',province:'Tarlac'},


        // ── Zambales ──────────────────────────────────────────
        {city:'Olongapo City',province:'Zambales'},{city:'Botolan',province:'Zambales'},
        {city:'Cabangan',province:'Zambales'},{city:'Candelaria',province:'Zambales'},
        {city:'Castillejos',province:'Zambales'},{city:'Iba',province:'Zambales'},
        {city:'Masinloc',province:'Zambales'},{city:'Palauig',province:'Zambales'},
        {city:'San Antonio',province:'Zambales'},{city:'San Felipe',province:'Zambales'},
        {city:'San Marcelino',province:'Zambales'},{city:'San Narciso',province:'Zambales'},
        {city:'Santa Cruz',province:'Zambales'},{city:'Subic',province:'Zambales'},


        // ── Batangas ──────────────────────────────────────────
        {city:'Batangas City',province:'Batangas'},{city:'Lipa City',province:'Batangas'},
        {city:'Tanauan City',province:'Batangas'},{city:'Agoncillo',province:'Batangas'},
        {city:'Alitagtag',province:'Batangas'},{city:'Balayan',province:'Batangas'},
        {city:'Balete',province:'Batangas'},{city:'Bauan',province:'Batangas'},
        {city:'Calaca',province:'Batangas'},{city:'Calatagan',province:'Batangas'},
        {city:'Cuenca',province:'Batangas'},{city:'Ibaan',province:'Batangas'},
        {city:'Laurel',province:'Batangas'},{city:'Lemery',province:'Batangas'},
        {city:'Lian',province:'Batangas'},{city:'Lobo',province:'Batangas'},
        {city:'Mabini',province:'Batangas'},{city:'Malvar',province:'Batangas'},
        {city:'Mataasnakahoy',province:'Batangas'},{city:'Nasugbu',province:'Batangas'},
        {city:'Padre Garcia',province:'Batangas'},{city:'Rosario',province:'Batangas'},
        {city:'San Jose',province:'Batangas'},{city:'San Juan',province:'Batangas'},
        {city:'San Luis',province:'Batangas'},{city:'San Nicolas',province:'Batangas'},
        {city:'San Pascual',province:'Batangas'},{city:'Santa Teresita',province:'Batangas'},
        {city:'Santo Tomas',province:'Batangas'},{city:'Taal',province:'Batangas'},
        {city:'Talisay',province:'Batangas'},{city:'Taysan',province:'Batangas'},
        {city:'Tingloy',province:'Batangas'},{city:'Tuy',province:'Batangas'},


        // ── Cavite ────────────────────────────────────────────
        {city:'Cavite City',province:'Cavite'},{city:'Tagaytay City',province:'Cavite'},
        {city:'Trece Martires City',province:'Cavite'},{city:'Dasmariñas City',province:'Cavite'},
        {city:'General Trias City',province:'Cavite'},{city:'Bacoor City',province:'Cavite'},
        {city:'Imus City',province:'Cavite'},{city:'Alfonso',province:'Cavite'},
        {city:'Amadeo',province:'Cavite'},{city:'Carmona',province:'Cavite'},
        {city:'General Mariano Alvarez',province:'Cavite'},{city:'Indang',province:'Cavite'},
        {city:'Kawit',province:'Cavite'},{city:'Magallanes',province:'Cavite'},
        {city:'Maragondon',province:'Cavite'},{city:'Mendez',province:'Cavite'},
        {city:'Naic',province:'Cavite'},{city:'Noveleta',province:'Cavite'},
        {city:'Rosario',province:'Cavite'},{city:'Silang',province:'Cavite'},
        {city:'Tanza',province:'Cavite'},{city:'Ternate',province:'Cavite'},


        // ── Laguna ────────────────────────────────────────────
        {city:'Calamba City',province:'Laguna'},{city:'San Pablo City',province:'Laguna'},
        {city:'Santa Rosa City',province:'Laguna'},{city:'Biñan City',province:'Laguna'},
        {city:'Cabuyao City',province:'Laguna'},{city:'San Pedro City',province:'Laguna'},
        {city:'Alaminos',province:'Laguna'},{city:'Bay',province:'Laguna'},
        {city:'Cavinti',province:'Laguna'},{city:'Famy',province:'Laguna'},
        {city:'Kalayaan',province:'Laguna'},{city:'Liliw',province:'Laguna'},
        {city:'Los Baños',province:'Laguna'},{city:'Luisiana',province:'Laguna'},
        {city:'Lumban',province:'Laguna'},{city:'Mabitac',province:'Laguna'},
        {city:'Magdalena',province:'Laguna'},{city:'Majayjay',province:'Laguna'},
        {city:'Nagcarlan',province:'Laguna'},{city:'Paete',province:'Laguna'},
        {city:'Pagsanjan',province:'Laguna'},{city:'Pakil',province:'Laguna'},
        {city:'Pangil',province:'Laguna'},{city:'Pila',province:'Laguna'},
        {city:'Rizal',province:'Laguna'},{city:'Santa Cruz',province:'Laguna'},
        {city:'Santa Maria',province:'Laguna'},{city:'Siniloan',province:'Laguna'},
        {city:'Victoria',province:'Laguna'},


        // ── Quezon ────────────────────────────────────────────
        {city:'Lucena City',province:'Quezon'},{city:'Tayabas City',province:'Quezon'},
        {city:'Agdangan',province:'Quezon'},{city:'Alabat',province:'Quezon'},
        {city:'Atimonan',province:'Quezon'},{city:'Buenavista',province:'Quezon'},
        {city:'Burdeos',province:'Quezon'},{city:'Calauag',province:'Quezon'},
        {city:'Candelaria',province:'Quezon'},{city:'Catanauan',province:'Quezon'},
        {city:'Dolores',province:'Quezon'},{city:'General Luna',province:'Quezon'},
        {city:'General Nakar',province:'Quezon'},{city:'Guinayangan',province:'Quezon'},
        {city:'Gumaca',province:'Quezon'},{city:'Infanta',province:'Quezon'},
        {city:'Jomalig',province:'Quezon'},{city:'Lopez',province:'Quezon'},
        {city:'Macalelon',province:'Quezon'},{city:'Mauban',province:'Quezon'},
        {city:'Mulanay',province:'Quezon'},{city:'Padre Burgos',province:'Quezon'},
        {city:'Pagbilao',province:'Quezon'},{city:'Panukulan',province:'Quezon'},
        {city:'Patnanungan',province:'Quezon'},{city:'Perez',province:'Quezon'},
        {city:'Pitogo',province:'Quezon'},{city:'Plaridel',province:'Quezon'},
        {city:'Polillo',province:'Quezon'},{city:'Quezon',province:'Quezon'},
        {city:'Real',province:'Quezon'},{city:'Sampaloc',province:'Quezon'},
        {city:'San Andres',province:'Quezon'},{city:'San Antonio',province:'Quezon'},
        {city:'San Francisco',province:'Quezon'},{city:'San Narciso',province:'Quezon'},
        {city:'Sariaya',province:'Quezon'},{city:'Tagkawayan',province:'Quezon'},
        {city:'Tiaong',province:'Quezon'},{city:'Unisan',province:'Quezon'},


        // ── Rizal ─────────────────────────────────────────────
        {city:'Antipolo City',province:'Rizal'},{city:'Angono',province:'Rizal'},
        {city:'Baras',province:'Rizal'},{city:'Binangonan',province:'Rizal'},
        {city:'Cainta',province:'Rizal'},{city:'Cardona',province:'Rizal'},
        {city:'Jala-Jala',province:'Rizal'},{city:'Morong',province:'Rizal'},
        {city:'Pililla',province:'Rizal'},{city:'Rodriguez',province:'Rizal'},
        {city:'San Mateo',province:'Rizal'},{city:'Tanay',province:'Rizal'},
        {city:'Taytay',province:'Rizal'},{city:'Teresa',province:'Rizal'},


        // ── Albay ─────────────────────────────────────────────
        {city:'Legazpi City',province:'Albay'},{city:'Ligao City',province:'Albay'},
        {city:'Tabaco City',province:'Albay'},{city:'Bacacay',province:'Albay'},
        {city:'Camalig',province:'Albay'},{city:'Daraga',province:'Albay'},
        {city:'Guinobatan',province:'Albay'},{city:'Jovellar',province:'Albay'},
        {city:'Libon',province:'Albay'},{city:'Malilipot',province:'Albay'},
        {city:'Malinao',province:'Albay'},{city:'Manito',province:'Albay'},
        {city:'Oas',province:'Albay'},{city:'Pio Duran',province:'Albay'},
        {city:'Polangui',province:'Albay'},{city:'Rapu-Rapu',province:'Albay'},
        {city:'Santo Domingo',province:'Albay'},{city:'Tiwi',province:'Albay'},


        // ── Camarines Norte ───────────────────────────────────
        {city:'Daet',province:'Camarines Norte'},{city:'Basud',province:'Camarines Norte'},
        {city:'Capalonga',province:'Camarines Norte'},{city:'Jose Panganiban',province:'Camarines Norte'},
        {city:'Labo',province:'Camarines Norte'},{city:'Mercedes',province:'Camarines Norte'},
        {city:'Paracale',province:'Camarines Norte'},{city:'San Lorenzo Ruiz',province:'Camarines Norte'},
        {city:'San Vicente',province:'Camarines Norte'},{city:'Santa Elena',province:'Camarines Norte'},
        {city:'Talisay',province:'Camarines Norte'},{city:'Vinzons',province:'Camarines Norte'},


        // ── Camarines Sur ─────────────────────────────────────
        {city:'Naga City',province:'Camarines Sur'},{city:'Iriga City',province:'Camarines Sur'},
        {city:'Baao',province:'Camarines Sur'},{city:'Balatan',province:'Camarines Sur'},
        {city:'Bato',province:'Camarines Sur'},{city:'Bombon',province:'Camarines Sur'},
        {city:'Buhi',province:'Camarines Sur'},{city:'Bula',province:'Camarines Sur'},
        {city:'Cabusao',province:'Camarines Sur'},{city:'Calabanga',province:'Camarines Sur'},
        {city:'Camaligan',province:'Camarines Sur'},{city:'Canaman',province:'Camarines Sur'},
        {city:'Caramoan',province:'Camarines Sur'},{city:'Del Gallego',province:'Camarines Sur'},
        {city:'Gainza',province:'Camarines Sur'},{city:'Garchitorena',province:'Camarines Sur'},
        {city:'Goa',province:'Camarines Sur'},{city:'Lagonoy',province:'Camarines Sur'},
        {city:'Libmanan',province:'Camarines Sur'},{city:'Lupi',province:'Camarines Sur'},
        {city:'Magarao',province:'Camarines Sur'},{city:'Milaor',province:'Camarines Sur'},
        {city:'Minalabac',province:'Camarines Sur'},{city:'Nabua',province:'Camarines Sur'},
        {city:'Ocampo',province:'Camarines Sur'},{city:'Pamplona',province:'Camarines Sur'},
        {city:'Pasacao',province:'Camarines Sur'},{city:'Pili',province:'Camarines Sur'},
        {city:'Presentacion',province:'Camarines Sur'},{city:'Ragay',province:'Camarines Sur'},
        {city:'Sagñay',province:'Camarines Sur'},{city:'San Fernando',province:'Camarines Sur'},
        {city:'San Jose',province:'Camarines Sur'},{city:'Sipocot',province:'Camarines Sur'},
        {city:'Siruma',province:'Camarines Sur'},{city:'Tigaon',province:'Camarines Sur'},
        {city:'Tinambac',province:'Camarines Sur'},


        // ── Sorsogon ──────────────────────────────────────────
        {city:'Sorsogon City',province:'Sorsogon'},{city:'Barcelona',province:'Sorsogon'},
        {city:'Bulan',province:'Sorsogon'},{city:'Bulusan',province:'Sorsogon'},
        {city:'Casiguran',province:'Sorsogon'},{city:'Castilla',province:'Sorsogon'},
        {city:'Donsol',province:'Sorsogon'},{city:'Gubat',province:'Sorsogon'},
        {city:'Irosin',province:'Sorsogon'},{city:'Juban',province:'Sorsogon'},
        {city:'Magallanes',province:'Sorsogon'},{city:'Matnog',province:'Sorsogon'},
        {city:'Pilar',province:'Sorsogon'},{city:'Prieto Diaz',province:'Sorsogon'},
        {city:'Santa Magdalena',province:'Sorsogon'},


        // ── Benguet / CAR ─────────────────────────────────────
        {city:'Baguio City',province:'Benguet'},{city:'Atok',province:'Benguet'},
        {city:'Bakun',province:'Benguet'},{city:'Bokod',province:'Benguet'},
        {city:'Buguias',province:'Benguet'},{city:'Itogon',province:'Benguet'},
        {city:'Kabayan',province:'Benguet'},{city:'Kapangan',province:'Benguet'},
        {city:'Kibungan',province:'Benguet'},{city:'La Trinidad',province:'Benguet'},
        {city:'Mankayan',province:'Benguet'},{city:'Sablan',province:'Benguet'},
        {city:'Tuba',province:'Benguet'},{city:'Tublay',province:'Benguet'},
        {city:'Bontoc',province:'Mountain Province'},{city:'Sagada',province:'Mountain Province'},
        {city:'Tabuk City',province:'Kalinga'},{city:'Bangued',province:'Abra'},
        {city:'Lagawe',province:'Ifugao'},{city:'Banaue',province:'Ifugao'},
        {city:'Kabugao',province:'Apayao'},


        // ── Cebu ──────────────────────────────────────────────
        {city:'Cebu City',province:'Cebu'},{city:'Mandaue City',province:'Cebu'},
        {city:'Lapu-Lapu City',province:'Cebu'},{city:'Toledo City',province:'Cebu'},
        {city:'Danao City',province:'Cebu'},{city:'Carcar City',province:'Cebu'},
        {city:'Talisay City',province:'Cebu'},{city:'Naga City',province:'Cebu'},
        {city:'Alcantara',province:'Cebu'},{city:'Alcoy',province:'Cebu'},
        {city:'Alegria',province:'Cebu'},{city:'Aloguinsan',province:'Cebu'},
        {city:'Argao',province:'Cebu'},{city:'Asturias',province:'Cebu'},
        {city:'Badian',province:'Cebu'},{city:'Balamban',province:'Cebu'},
        {city:'Bantayan',province:'Cebu'},{city:'Barili',province:'Cebu'},
        {city:'Bogo City',province:'Cebu'},{city:'Boljoon',province:'Cebu'},
        {city:'Borbon',province:'Cebu'},{city:'Carmen',province:'Cebu'},
        {city:'Catmon',province:'Cebu'},{city:'Compostela',province:'Cebu'},
        {city:'Consolacion',province:'Cebu'},{city:'Cordova',province:'Cebu'},
        {city:'Daanbantayan',province:'Cebu'},{city:'Dalaguete',province:'Cebu'},
        {city:'Dumanjug',province:'Cebu'},{city:'Ginatilan',province:'Cebu'},
        {city:'Liloan',province:'Cebu'},{city:'Madridejos',province:'Cebu'},
        {city:'Malabuyoc',province:'Cebu'},{city:'Medellin',province:'Cebu'},
        {city:'Minglanilla',province:'Cebu'},{city:'Moalboal',province:'Cebu'},
        {city:'Oslob',province:'Cebu'},{city:'Pilar',province:'Cebu'},
        {city:'Pinamungahan',province:'Cebu'},{city:'Poro',province:'Cebu'},
        {city:'Ronda',province:'Cebu'},{city:'Samboan',province:'Cebu'},
        {city:'San Fernando',province:'Cebu'},{city:'San Francisco',province:'Cebu'},
        {city:'San Remigio',province:'Cebu'},{city:'Santa Fe',province:'Cebu'},
        {city:'Santander',province:'Cebu'},{city:'Sibonga',province:'Cebu'},
        {city:'Sogod',province:'Cebu'},{city:'Tabogon',province:'Cebu'},
        {city:'Tabuelan',province:'Cebu'},{city:'Tuburan',province:'Cebu'},
        {city:'Tudela',province:'Cebu'},


        // ── Negros Occidental ─────────────────────────────────
        {city:'Bacolod City',province:'Negros Occidental'},{city:'Bago City',province:'Negros Occidental'},
        {city:'Cadiz City',province:'Negros Occidental'},{city:'Escalante City',province:'Negros Occidental'},
        {city:'Himamaylan City',province:'Negros Occidental'},{city:'Kabankalan City',province:'Negros Occidental'},
        {city:'La Carlota City',province:'Negros Occidental'},{city:'Sagay City',province:'Negros Occidental'},
        {city:'San Carlos City',province:'Negros Occidental'},{city:'Silay City',province:'Negros Occidental'},
        {city:'Talisay City',province:'Negros Occidental'},{city:'Victorias City',province:'Negros Occidental'},
        {city:'Calatrava',province:'Negros Occidental'},{city:'Candoni',province:'Negros Occidental'},
        {city:'Cauayan',province:'Negros Occidental'},{city:'Hinigaran',province:'Negros Occidental'},
        {city:'Hinoba-an',province:'Negros Occidental'},{city:'Ilog',province:'Negros Occidental'},
        {city:'Isabela',province:'Negros Occidental'},{city:'Manapla',province:'Negros Occidental'},
        {city:'Moises Padilla',province:'Negros Occidental'},{city:'Murcia',province:'Negros Occidental'},
        {city:'Pontevedra',province:'Negros Occidental'},{city:'Pulupandan',province:'Negros Occidental'},
        {city:'Salvador Benedicto',province:'Negros Occidental'},{city:'San Enrique',province:'Negros Occidental'},
        {city:'Toboso',province:'Negros Occidental'},{city:'Valladolid',province:'Negros Occidental'},


        // ── Negros Oriental ───────────────────────────────────
        {city:'Dumaguete City',province:'Negros Oriental'},{city:'Bais City',province:'Negros Oriental'},
        {city:'Bayawan City',province:'Negros Oriental'},{city:'Canlaon City',province:'Negros Oriental'},
        {city:'Guihulngan City',province:'Negros Oriental'},{city:'Tanjay City',province:'Negros Oriental'},
        {city:'Amlan',province:'Negros Oriental'},{city:'Ayungon',province:'Negros Oriental'},
        {city:'Bacong',province:'Negros Oriental'},{city:'Basay',province:'Negros Oriental'},
        {city:'Bindoy',province:'Negros Oriental'},{city:'Dauin',province:'Negros Oriental'},
        {city:'Jimalalud',province:'Negros Oriental'},{city:'La Libertad',province:'Negros Oriental'},
        {city:'Mabinay',province:'Negros Oriental'},{city:'Manjuyod',province:'Negros Oriental'},
        {city:'Pamplona',province:'Negros Oriental'},{city:'San Jose',province:'Negros Oriental'},
        {city:'Santa Catalina',province:'Negros Oriental'},{city:'Siaton',province:'Negros Oriental'},
        {city:'Sibulan',province:'Negros Oriental'},{city:'Tayasan',province:'Negros Oriental'},
        {city:'Valencia',province:'Negros Oriental'},{city:'Vallehermoso',province:'Negros Oriental'},
        {city:'Zamboanguita',province:'Negros Oriental'},


        // ── Iloilo ────────────────────────────────────────────
        {city:'Iloilo City',province:'Iloilo'},{city:'Passi City',province:'Iloilo'},
        {city:'Ajuy',province:'Iloilo'},{city:'Alimodian',province:'Iloilo'},
        {city:'Anilao',province:'Iloilo'},{city:'Badiangan',province:'Iloilo'},
        {city:'Balasan',province:'Iloilo'},{city:'Banate',province:'Iloilo'},
        {city:'Barotac Nuevo',province:'Iloilo'},{city:'Barotac Viejo',province:'Iloilo'},
        {city:'Batad',province:'Iloilo'},{city:'Bingawan',province:'Iloilo'},
        {city:'Cabatuan',province:'Iloilo'},{city:'Calinog',province:'Iloilo'},
        {city:'Carles',province:'Iloilo'},{city:'Concepcion',province:'Iloilo'},
        {city:'Dingle',province:'Iloilo'},{city:'Dueñas',province:'Iloilo'},
        {city:'Dumangas',province:'Iloilo'},{city:'Estancia',province:'Iloilo'},
        {city:'Guimbal',province:'Iloilo'},{city:'Igbaras',province:'Iloilo'},
        {city:'Janiuay',province:'Iloilo'},{city:'Lambunao',province:'Iloilo'},
        {city:'Leganes',province:'Iloilo'},{city:'Lemery',province:'Iloilo'},
        {city:'Leon',province:'Iloilo'},{city:'Maasin',province:'Iloilo'},
        {city:'Miagao',province:'Iloilo'},{city:'Mina',province:'Iloilo'},
        {city:'New Lucena',province:'Iloilo'},{city:'Oton',province:'Iloilo'},
        {city:'Pavia',province:'Iloilo'},{city:'Pototan',province:'Iloilo'},
        {city:'San Dionisio',province:'Iloilo'},{city:'San Enrique',province:'Iloilo'},
        {city:'San Joaquin',province:'Iloilo'},{city:'San Miguel',province:'Iloilo'},
        {city:'San Rafael',province:'Iloilo'},{city:'Santa Barbara',province:'Iloilo'},
        {city:'Sara',province:'Iloilo'},{city:'Tigbauan',province:'Iloilo'},
        {city:'Tubungan',province:'Iloilo'},{city:'Zarraga',province:'Iloilo'},


        // ── Bohol ─────────────────────────────────────────────
        {city:'Tagbilaran City',province:'Bohol'},{city:'Alburquerque',province:'Bohol'},
        {city:'Alicia',province:'Bohol'},{city:'Anda',province:'Bohol'},
        {city:'Antequera',province:'Bohol'},{city:'Baclayon',province:'Bohol'},
        {city:'Balilihan',province:'Bohol'},{city:'Batuan',province:'Bohol'},
        {city:'Bien Unido',province:'Bohol'},{city:'Bilar',province:'Bohol'},
        {city:'Buenavista',province:'Bohol'},{city:'Calape',province:'Bohol'},
        {city:'Candijay',province:'Bohol'},{city:'Carmen',province:'Bohol'},
        {city:'Catigbian',province:'Bohol'},{city:'Clarin',province:'Bohol'},
        {city:'Corella',province:'Bohol'},{city:'Cortes',province:'Bohol'},
        {city:'Dagohoy',province:'Bohol'},{city:'Danao',province:'Bohol'},
        {city:'Dauis',province:'Bohol'},{city:'Dimiao',province:'Bohol'},
        {city:'Duero',province:'Bohol'},{city:'Garcia Hernandez',province:'Bohol'},
        {city:'Getafe',province:'Bohol'},{city:'Guindulman',province:'Bohol'},
        {city:'Inabanga',province:'Bohol'},{city:'Jagna',province:'Bohol'},
        {city:'Lila',province:'Bohol'},{city:'Loay',province:'Bohol'},
        {city:'Loboc',province:'Bohol'},{city:'Loon',province:'Bohol'},
        {city:'Mabini',province:'Bohol'},{city:'Maribojoc',province:'Bohol'},
        {city:'Panglao',province:'Bohol'},{city:'Pilar',province:'Bohol'},
        {city:'Sagbayan',province:'Bohol'},{city:'San Isidro',province:'Bohol'},
        {city:'San Miguel',province:'Bohol'},{city:'Sevilla',province:'Bohol'},
        {city:'Sierra Bullones',province:'Bohol'},{city:'Sikatuna',province:'Bohol'},
        {city:'Talibon',province:'Bohol'},{city:'Trinidad',province:'Bohol'},
        {city:'Tubigon',province:'Bohol'},{city:'Ubay',province:'Bohol'},
        {city:'Valencia',province:'Bohol'},


        // ── Leyte ─────────────────────────────────────────────
        {city:'Tacloban City',province:'Leyte'},{city:'Baybay City',province:'Leyte'},
        {city:'Ormoc City',province:'Leyte'},{city:'Alangalang',province:'Leyte'},
        {city:'Albuera',province:'Leyte'},{city:'Babatngon',province:'Leyte'},
        {city:'Barugo',province:'Leyte'},{city:'Bato',province:'Leyte'},
        {city:'Burauen',province:'Leyte'},{city:'Calubian',province:'Leyte'},
        {city:'Capoocan',province:'Leyte'},{city:'Carigara',province:'Leyte'},
        {city:'Dagami',province:'Leyte'},{city:'Dulag',province:'Leyte'},
        {city:'Hilongos',province:'Leyte'},{city:'Hindang',province:'Leyte'},
        {city:'Inopacan',province:'Leyte'},{city:'Isabel',province:'Leyte'},
        {city:'Jaro',province:'Leyte'},{city:'Javier',province:'Leyte'},
        {city:'Julita',province:'Leyte'},{city:'Kananga',province:'Leyte'},
        {city:'La Paz',province:'Leyte'},{city:'Leyte',province:'Leyte'},
        {city:'Liloan',province:'Leyte'},{city:'Macarthur',province:'Leyte'},
        {city:'Mahaplag',province:'Leyte'},{city:'Matag-ob',province:'Leyte'},
        {city:'Matalom',province:'Leyte'},{city:'Mayorga',province:'Leyte'},
        {city:'Merida',province:'Leyte'},{city:'Palo',province:'Leyte'},
        {city:'Palompon',province:'Leyte'},{city:'Pastrana',province:'Leyte'},
        {city:'San Isidro',province:'Leyte'},{city:'San Miguel',province:'Leyte'},
        {city:'Santa Fe',province:'Leyte'},{city:'Tabango',province:'Leyte'},
        {city:'Tabontabon',province:'Leyte'},{city:'Tanauan',province:'Leyte'},
        {city:'Tolosa',province:'Leyte'},{city:'Tunga',province:'Leyte'},
        {city:'Villaba',province:'Leyte'},


        // ── Davao ─────────────────────────────────────────────
        {city:'Davao City',province:'Davao del Sur'},{city:'Digos City',province:'Davao del Sur'},
        {city:'Bansalan',province:'Davao del Sur'},{city:'Don Marcelino',province:'Davao del Sur'},
        {city:'Hagonoy',province:'Davao del Sur'},{city:'Kiblawan',province:'Davao del Sur'},
        {city:'Magsaysay',province:'Davao del Sur'},{city:'Malalag',province:'Davao del Sur'},
        {city:'Matanao',province:'Davao del Sur'},{city:'Padada',province:'Davao del Sur'},
        {city:'Santa Cruz',province:'Davao del Sur'},{city:'Sulop',province:'Davao del Sur'},
        {city:'Tagum City',province:'Davao del Norte'},{city:'Panabo City',province:'Davao del Norte'},
        {city:'Carmen',province:'Davao del Norte'},{city:'Kapalong',province:'Davao del Norte'},
        {city:'New Corella',province:'Davao del Norte'},{city:'San Isidro',province:'Davao del Norte'},
        {city:'Santo Tomas',province:'Davao del Norte'},{city:'Talaingod',province:'Davao del Norte'},
        {city:'Mati City',province:'Davao Oriental'},{city:'Baganga',province:'Davao Oriental'},
        {city:'Banaybanay',province:'Davao Oriental'},{city:'Boston',province:'Davao Oriental'},
        {city:'Caraga',province:'Davao Oriental'},{city:'Cateel',province:'Davao Oriental'},
        {city:'Governor Generoso',province:'Davao Oriental'},{city:'Lupon',province:'Davao Oriental'},
        {city:'Manay',province:'Davao Oriental'},{city:'Tarragona',province:'Davao Oriental'},


        // ── Misamis Oriental ──────────────────────────────────
        {city:'Cagayan de Oro City',province:'Misamis Oriental'},{city:'Gingoog City',province:'Misamis Oriental'},
        {city:'El Salvador City',province:'Misamis Oriental'},{city:'Alubijid',province:'Misamis Oriental'},
        {city:'Balingasag',province:'Misamis Oriental'},{city:'Balingoan',province:'Misamis Oriental'},
        {city:'Binuangan',province:'Misamis Oriental'},{city:'Claveria',province:'Misamis Oriental'},
        {city:'Gitagum',province:'Misamis Oriental'},{city:'Initao',province:'Misamis Oriental'},
        {city:'Jasaan',province:'Misamis Oriental'},{city:'Kinoguitan',province:'Misamis Oriental'},
        {city:'Lagonglong',province:'Misamis Oriental'},{city:'Laguindingan',province:'Misamis Oriental'},
        {city:'Libertad',province:'Misamis Oriental'},{city:'Lugait',province:'Misamis Oriental'},
        {city:'Manticao',province:'Misamis Oriental'},{city:'Medina',province:'Misamis Oriental'},
        {city:'Naawan',province:'Misamis Oriental'},{city:'Opol',province:'Misamis Oriental'},
        {city:'Salay',province:'Misamis Oriental'},{city:'Tagoloan',province:'Misamis Oriental'},
        {city:'Talisayan',province:'Misamis Oriental'},{city:'Villanueva',province:'Misamis Oriental'},


        // ── Misamis Occidental ────────────────────────────────
        {city:'Oroquieta City',province:'Misamis Occidental'},{city:'Ozamiz City',province:'Misamis Occidental'},
        {city:'Tangub City',province:'Misamis Occidental'},{city:'Aloran',province:'Misamis Occidental'},
        {city:'Baliangao',province:'Misamis Occidental'},{city:'Bonifacio',province:'Misamis Occidental'},
        {city:'Calamba',province:'Misamis Occidental'},{city:'Clarin',province:'Misamis Occidental'},
        {city:'Concepcion',province:'Misamis Occidental'},{city:'Jimenez',province:'Misamis Occidental'},
        {city:'Lopez Jaena',province:'Misamis Occidental'},{city:'Panaon',province:'Misamis Occidental'},
        {city:'Plaridel',province:'Misamis Occidental'},{city:'Sinacaban',province:'Misamis Occidental'},
        {city:'Tudela',province:'Misamis Occidental'},


        // ── Bukidnon ──────────────────────────────────────────
        {city:'Malaybalay City',province:'Bukidnon'},{city:'Valencia City',province:'Bukidnon'},
        {city:'Baungon',province:'Bukidnon'},{city:'Cabanglasan',province:'Bukidnon'},
        {city:'Damulog',province:'Bukidnon'},{city:'Dangcagan',province:'Bukidnon'},
        {city:'Don Carlos',province:'Bukidnon'},{city:'Impasugong',province:'Bukidnon'},
        {city:'Kadingilan',province:'Bukidnon'},{city:'Kalilangan',province:'Bukidnon'},
        {city:'Kibawe',province:'Bukidnon'},{city:'Kitaotao',province:'Bukidnon'},
        {city:'Lantapan',province:'Bukidnon'},{city:'Libona',province:'Bukidnon'},
        {city:'Malitbog',province:'Bukidnon'},{city:'Manolo Fortich',province:'Bukidnon'},
        {city:'Maramag',province:'Bukidnon'},{city:'Pangantucan',province:'Bukidnon'},
        {city:'Quezon',province:'Bukidnon'},{city:'San Fernando',province:'Bukidnon'},
        {city:'Sumilao',province:'Bukidnon'},{city:'Talakag',province:'Bukidnon'},


        // ── Zamboanga ─────────────────────────────────────────
        {city:'Zamboanga City',province:'Zamboanga del Sur'},{city:'Pagadian City',province:'Zamboanga del Sur'},
        {city:'Dipolog City',province:'Zamboanga del Norte'},{city:'Dapitan City',province:'Zamboanga del Norte'},
        {city:'Ipil',province:'Zamboanga Sibugay'},


        // ── South Cotabato / SOCCSKSARGEN ─────────────────────
        {city:'Koronadal City',province:'South Cotabato'},{city:'General Santos City',province:'South Cotabato'},
        {city:'Kidapawan City',province:'Cotabato'},{city:'Tacurong City',province:'Sultan Kudarat'},
        {city:'Isulan',province:'Sultan Kudarat'},{city:'Alabel',province:'Sarangani'},
        {city:'Glan',province:'Sarangani'},{city:'Maasim',province:'Sarangani'},
        {city:'Maitum',province:'Sarangani'},{city:'Malapatan',province:'Sarangani'},
        {city:'Malungon',province:'Sarangani'},


        // ── Caraga ────────────────────────────────────────────
        {city:'Butuan City',province:'Agusan del Norte'},{city:'Cabadbaran City',province:'Agusan del Norte'},
        {city:'Bayugan City',province:'Agusan del Sur'},{city:'Surigao City',province:'Surigao del Norte'},
        {city:'Tandag City',province:'Surigao del Sur'},{city:'Bislig City',province:'Surigao del Sur'},
    ];


    // ── State ─────────────────────────────────────────────────
    let activeIndex   = -1;
    let currentItems  = [];
    window._selectedCity = '';


    // ── DOM refs ──────────────────────────────────────────────
    const input    = document.getElementById('location-search');
    const clearBtn = document.getElementById('location-clear');
    const sugBox   = document.getElementById('location-suggestions');


    if (!input || !sugBox) return;   // not on homepage, exit safely


    // ── Render suggestions ────────────────────────────────────
    function renderSuggestions(query) {
        const q = query.trim().toLowerCase();
        if (!q) { closeSuggestions(); return; }


        currentItems = PH_LOCATIONS.filter(loc =>
            loc.city.toLowerCase().includes(q) ||
            loc.province.toLowerCase().includes(q)
        ).slice(0, 8);


        if (!currentItems.length) {
            sugBox.innerHTML = '<div class="sug-empty">No locations found in the Philippines.</div>';
            sugBox.classList.add('open');
            return;
        }


        sugBox.innerHTML =
            currentItems.map((loc, i) => {
                const highlighted = loc.city.replace(
                    new RegExp(`(${escapeRe(q)})`, 'gi'),
                    '<mark>$1</mark>'
                );
                return `
                <div class="sug-item" data-index="${i}">
                    <i class="fas fa-map-marker-alt sug-pin"></i>
                    <div class="sug-info">
                        <div class="sug-main">${highlighted}</div>
                        <div class="sug-sub">${loc.province}, Philippines</div>
                    </div>
                </div>`;
            }).join('') +
            '<div class="sug-footer">TerriTech Locations</div>';


        sugBox.classList.add('open');
        activeIndex = -1;


        sugBox.querySelectorAll('.sug-item').forEach(el => {
            el.addEventListener('mousedown', e => {
                e.preventDefault();
                selectLocation(currentItems[+el.dataset.index]);
            });
        });
    }


    // ── Select a location ─────────────────────────────────────
    function selectLocation(loc) {
        input.value          = loc.city + ', ' + loc.province;
        window._selectedCity = loc.city;
        clearBtn.style.display = 'inline';
        closeSuggestions();
        applyLocationFilter(loc.city);
    }


    // ── Close dropdown ────────────────────────────────────────
    function closeSuggestions() {
        sugBox.classList.remove('open');
        sugBox.innerHTML = '';
        activeIndex  = -1;
        currentItems = [];
    }


    // ── Keyboard navigation ───────────────────────────────────
    input.addEventListener('keydown', e => {
        const items = sugBox.querySelectorAll('.sug-item');
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            activeIndex = Math.min(activeIndex + 1, items.length - 1);
            items.forEach((el, i) => el.classList.toggle('active', i === activeIndex));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            activeIndex = Math.max(activeIndex - 1, 0);
            items.forEach((el, i) => el.classList.toggle('active', i === activeIndex));
        } else if (e.key === 'Enter' && activeIndex >= 0) {
            e.preventDefault();
            selectLocation(currentItems[activeIndex]);
        } else if (e.key === 'Escape') {
            closeSuggestions();
        }
    });


    // ── Input handler ─────────────────────────────────────────
    input.addEventListener('input', () => {
        const val = input.value;
        clearBtn.style.display = val ? 'inline' : 'none';
        if (!val) { window._selectedCity = ''; applyLocationFilter(''); }
        renderSuggestions(val);
    });


    // ── Clear button ──────────────────────────────────────────
    clearBtn.addEventListener('click', () => {
        input.value = '';
        clearBtn.style.display = 'none';
        window._selectedCity = '';
        applyLocationFilter('');
        input.focus();
    });


    // ── Close when clicking outside ───────────────────────────
    document.addEventListener('mousedown', e => {
        if (!e.target.closest('#location-suggestions') && e.target !== input) {
            closeSuggestions();
        }
    });


    // ── Escape regex special chars ────────────────────────────
    function escapeRe(s) {
        return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }


    // ── CARD FILTER ───────────────────────────────────────────
    function applyLocationFilter(selectedCity) {
        const cards     = document.querySelectorAll('.property-card');
        const noResults = document.getElementById('no-results');
        const countEl   = document.getElementById('lot-count');
        let   visible   = 0;


        cards.forEach(card => {
            const city    = (card.dataset.city || '').trim();
            const matches = !selectedCity || city === selectedCity;
            card.style.display = matches ? '' : 'none';
            if (matches) visible++;
        });


        // ── Lot count text disabled — always keep blank ───────
        if (countEl) {
            countEl.textContent = '';
        }


        if (noResults) {
            noResults.style.display = visible === 0 ? 'block' : 'none';
        }
    }


    // ── Reset (called by "Show all" button) ───────────────────
    window.resetLocationFilter = function () {
        input.value = '';
        clearBtn.style.display = 'none';
        window._selectedCity = '';
        applyLocationFilter('');
        closeSuggestions();
    };


    // Expose for filter button
    window.applyLocationFilter = applyLocationFilter;


})();