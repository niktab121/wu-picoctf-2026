// Writeups Data
const writeupsData = [
    // Web
    { id: 1, title: "Credential Stuffing", category: "Web", description: "Tester automatiquement les couples username;password d'un dump contre un service bancaire pour trouver des credentials réutilisés.", preview: "Flag: picoCTF{d0nt_r3u5e_cr3d3nt1als_433b090c}" },
    { id: 2, title: "Hashtag", category: "Web", description: "Challenge de sécurité web impliquant des hashtags et des failles web.", preview: "Writeup détaillé sur les techniques d'exploitation web." },
    { id: 3, title: "Old Session", category: "Web", description: "Exploitation de sessions obsolètes dans une application web.", preview: "Récupération de flags via les gestion des sessions." },
    { id: 4, title: "NoFA", category: "Web", description: "Contournement d'authentification à deux facteurs.", preview: "Analyse des failles dans l'implémentation 2FA." },
    { id: 5, title: "NorthSouth", category: "Web", description: "Challenge impliquant des routes et des redirections.", preview: "Exploitation des vulnérabilités de redirection." },
    { id: 6, title: "OrderOrder", category: "Web", description: "Manipulation d'ordres de traitement dans une application.", preview: "Race conditions et logique métier." },
    { id: 7, title: "SecretbOX", category: "Web", description: "Boîte secrète - accès non autorisé à des données sensibles.", preview: "Bypass de contrôles d'accès." },
    { id: 8, title: "Fool the Lockout", category: "Web", description: "Éviter les mécanismes de lockout de brute force.", preview: "Techniques de contournement des limitations." },
    { id: 9, title: "SQLmap1", category: "Web", description: "Injection SQL détectée et exploitée automatiquement.", preview: "Utilisation d'outils pour l'exploitation SQL." },

    // Crypto
    { id: 10, title: "ClusterRSA", category: "crypto", description: "Attaque sur RSA avec factorisation de clés.", preview: "Exploitation des faiblesses du chiffrement RSA." },
    { id: 11, title: "Cryptomaze", category: "crypto", description: "Labyrinthe de cryptographie - plusieurs niveaux de chiffrement.", preview: "Chaînage de différentes techniques cryptographiques." },
    { id: 12, title: "Black Cobra", category: "crypto", description: "Challenge de cryptanalyse avancée.", preview: "Analyse statistique et patterns de chiffrement." },
    { id: 13, title: "MSSAdvance", category: "crypto", description: "Advanced Message Stream Security.", preview: "Exploitation d'algorithmes de flux cryptographiques." },
    { id: 14, title: "Nottrue", category: "crypto", description: "Fausse implémentation cryptographique.", preview: "Identification des erreurs dans l'implémentation." },
    { id: 15, title: "Related Message", category: "crypto", description: "Attaque sur des messages cryptés liés.", preview: "Exploitation des dépendances entre messages." },
    { id: 16, title: "SecureDot", category: "crypto", description: "Sécurité basée sur des points dans un système.", preview: "Attaque géométrique sur crypto." },
    { id: 17, title: "ShiftRegister", category: "crypto", description: "Registre à décalage linéaire - LFSR.", preview: "Cryptanalyse de registre à décalage." },
    { id: 18, title: "Small Trouble", category: "crypto", description: "Petit problème cryptographique avec petite clé.", preview: "Brute force optimisé sur espaces réduits." },

    // Binaire
    { id: 19, title: "Echoescape1", category: "biniary", description: "Première partie du challenge d'écho et d'escape.", preview: "Exploitation de buffer overflow simple." },
    { id: 20, title: "Echoescape2", category: "biniary", description: "Deuxième partie - plus complexe.", preview: "Buffer overflow avec ASLR et autres protections." },
    { id: 21, title: "Heap Havoc", category: "biniary", description: "Corruption du heap pour obtenir l'accès.", preview: "Exploitation de vulnérabilités heap." },
    { id: 22, title: "OffsetcycleV2", category: "biniary", description: "Version améliorée du cycle d'offset.", preview: "Manipulation d'offsets mémoire." },
    { id: 23, title: "OfssetCycle", category: "biniary", description: "Cycle d'offset - première version.", preview: "Déplacement circulaire en mémoire." },
    { id: 24, title: "PizzaRouter", category: "biniary", description: "Routeur pizza - contrôle de flux binaire.", preview: "Manipulation du flux d'exécution." },
    { id: 25, title: "Tea Cash", category: "biniary", description: "Implémentation insécurisée de Tea (chiffrement).", preview: "Faiblesse dans le chiffrement Tea." },

    // Reverse Engineering
    { id: 26, title: "Autorev1", category: "reverse", description: "Reverse engineering automatique - niveau 1.", preview: "Analyse de code machine simple." },
    { id: 27, title: "JITFP", category: "reverse", description: "JIT compilation et code polymorphe.", preview: "Analyse dynamique de code instable." },
    { id: 28, title: "SecurepASS", category: "reverse", description: "Extraction de mot de passe sécurisé.", preview: "Décompilation et analyse de contrôles d'accès." },
    { id: 29, title: "Silent", category: "reverse", description: "Code silencieux - comportement caché.", preview: "Identification de code obfusqué." },
    { id: 30, title: "The Add", category: "reverse", description: "L'addition - logique mathématique cachée.", preview: "Réconstruction d'algorithmes simples." },

    // Blockchain
    { id: 31, title: "Access Control", category: "Blockchains", description: "Contrat Solidity avec faille de contrôle d'accès.", preview: "Exploitation de contrats intelligents mal sécurisés." },
    { id: 32, title: "Front Running", category: "Blockchains", description: "Attaque front-running sur blockchain.", preview: "Manipulation de l'ordre des transactions." },
    { id: 33, title: "Reentrance", category: "Blockchains", description: "Attaque reentrante sur smart contract.", preview: "The DAO attack - vulnérabilité classique." },
    { id: 34, title: "SmartOverflow", category: "Blockchains", description: "Débordement d'entier dans contrat intelligent.", preview: "Integer overflow/underflow en Solidity." },

    // Forensic
    { id: 35, title: "BinaryDigit", category: "forensic", description: "Extraction de données binaires d'une image.", preview: "Stéganographie binaire et carving." },
    { id: 36, title: "Disko4", category: "forensic", description: "Analyse de disque - quatrième version.", preview: "Récupération de fichiers supprimés." },
    { id: 37, title: "ForensicGit", category: "forensic", description: "Forensique appliquée à Git.", preview: "Analyse d'historique Git compromis." },
    { id: 38, title: "ForensicGit1", category: "forensic", description: "Forensique Git version 1.", preview: "Récupération de commits effacés." },
    { id: 39, title: "ForensicGit2", category: "forensic", description: "Forensique Git version 2.", preview: "Analyse d'objets Git corrompus." },
    { id: 40, title: "Timeline", category: "forensic", description: "Reconstruction de chronologie d'événements.", preview: "Analyse mactime et reconstruction." },
    { id: 41, title: "Timeline1", category: "forensic", description: "Timeline - version avancée.", preview: "Chronologie complexe multi-sources." },
    { id: 42, title: "Rogue Tower", category: "forensic", description: "Tour cellulaire pirate diffusant sur un réseau non autorisé.", preview: "Analyse de trafic réseau pour identifier une tour rogue et récupérer le flag exfiltré." },

    // General Skills
    { id: 43, title: "Bytemancy2", category: "gENERAL sKILL", description: "Manipulation des bytes - niveau 2.", preview: "Opérations bitwise et encodages." },
    { id: 44, title: "Bytemancy3", category: "gENERAL sKILL", description: "Manipulation des bytes - niveau 3.", preview: "Transformations hexadécimales avancées." },
    { id: 45, title: "Faillure", category: "gENERAL sKILL", description: "Gestion des erreurs et exceptions.", preview: "Analyse des codes d'erreur." },
    { id: 46, title: "Multicode", category: "gENERAL sKILL", description: "Encodages multiples - UTF-8, Base64, etc.", preview: "Conversion entre différents encodages." },
    { id: 47, title: "Password Profiler", category: "gENERAL sKILL", description: "Profiling de mots de passe.", preview: "Analyse de force des mots de passe." },
    { id: 48, title: "PrinterShare1", category: "gENERAL sKILL", description: "Partage d'imprimante - niveau 1.", preview: "Exploitation de services réseau." },
    { id: 49, title: "PrinterShare2", category: "gENERAL sKILL", description: "Partage d'imprimante - niveau 2.", preview: "Accès aux ressources partagées." },
    { id: 50, title: "Printerssshare3", category: "gENERAL sKILL", description: "SSH sur imprimante réseau.", preview: "Exploitation de services mal configurés." },
    { id: 51, title: "Secrets", category: "gENERAL sKILL", description: "Découverte de secrets hardcodés.", preview: "Extraction de clés et tokens sensibles." },
    { id: 52, title: "SudoMakeASandwich", category: "gENERAL sKILL", description: "Escalade de privilèges avec sudo.", preview: "CVE-2013-1775 et variantes." },
];

// DOM Elements
const hamburger = document.getElementById('hamburger');
const nav = document.getElementById('nav');
const writeupsGrid = document.getElementById('writeupsGrid');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const themeToggle = document.getElementById('themeToggle');
const modal = document.getElementById('modal');
const modalClose = document.getElementById('modalClose');
const modalTitle = document.getElementById('modalTitle');
const modalCategory = document.getElementById('modalCategory');
const modalBody = document.getElementById('modalBody');
const modalLink = document.getElementById('modalLink');
const nav_links = document.querySelectorAll('.nav-link');
const resultCount = document.getElementById('resultCount');
const totalCount = document.getElementById('totalCount');

// Theme Management
const initTheme = () => {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
};

const toggleTheme = () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
};

// Menu Management
const toggleMenu = () => {
    hamburger.classList.toggle('active');
    nav.classList.toggle('active');
};

const closeMenu = () => {
    hamburger.classList.remove('active');
    nav.classList.remove('active');
};

// Render writeups
let currentCategory = 'all';

const renderWriteups = (data = writeupsData) => {
    writeupsGrid.innerHTML = '';

    if (data.length === 0) {
        emptyState.style.display = 'block';
        resultCount.textContent = '0 writeups';
        return;
    }

    emptyState.style.display = 'none';
    resultCount.textContent = `${data.length} writeup${data.length !== 1 ? 's' : ''}`;

    data.forEach((writeup, index) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.style.animationDelay = `${index * 0.05}s`;
        
        card.innerHTML = `
            <span class="card-category">${writeup.category}</span>
            <h3 class="card-title">${writeup.title}</h3>
            <p class="card-description">${writeup.description}</p>
            <div class="card-footer">
                <span class="card-status">✓ Completed</span>
                <button class="card-btn">View writeup</button>
            </div>
        `;

        card.addEventListener('click', () => openModal(writeup));
        writeupsGrid.appendChild(card);
    });
};

// Modal Management
// Previously we dynamically fetched markdown files by path.  
// We now store full writeup text in `writeupContents` (see data.js).
// The key is the writeup title.

// markdown-to-html converter helper (used by modal)
const markdownToHtml = (fullContent) => {
    let htmlContent = fullContent
        // Handle code blocks first (before other formatting)
        .replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>')
        .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
        // Headers
        .replace(/^# (.+)$/gm, '<h1>$1</h1>')
        .replace(/^## (.+)$/gm, '<h2>$1</h2>')
        .replace(/^### (.+)$/gm, '<h3>$1</h3>')
        .replace(/^#### (.+)$/gm, '<h4>$1</h4>')
        // Inline code
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        // Bold and italic
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>')
        // Horizontal rules
        .replace(/^---$/gm, '<hr>')
        // Lists (basic)
        .replace(/^- (.+)$/gm, '<li>$1</li>')
        // Line breaks
        .replace(/\n\n/g, '</p><p>')
        .replace(/\n/g, '<br>');
    
    // Wrap in paragraphs
    htmlContent = '<p>' + htmlContent + '</p>';
    
    // Fix list formatting
    htmlContent = htmlContent.replace(/<p><li>/g, '<ul><li>').replace(/<\/li><\/p>/g, '</li></ul>');
    return htmlContent;
};

// no-op: content now embedded in data.js

const openModal = (writeup) => {
    modalTitle.textContent = writeup.title;
    modalCategory.textContent = writeup.category;

    modalBody.innerHTML = '<div style="text-align: center; padding: 2rem;">📄 Loading writeup...</div>';
    modal.classList.add('active');

    // retrieve embedded content from data.js
    const fullContent = writeupContents[writeup.title] || null;

    if (fullContent) {
        modalBody.innerHTML = markdownToHtml(fullContent);
        modalLink.parentElement.style.display = 'none';
    } else {
        // fallback summary
        const content = `
            <h3>Summary</h3>
            <p>${writeup.description}</p>
            
            <h3>Objective</h3>
            <p>Solve the challenge and obtain the picoCTF flag.</p>
            
            <h3>Solution Overview</h3>
            <p>${writeup.preview}</p>
            
            <p style="margin-top: 2rem; padding-top: 1rem; border-top: 1px solid var(--color-border); font-style: italic; color: var(--color-text-secondary);">
                ⚠️ Writeup content not found.
            </p>
        `;
        modalBody.innerHTML = content;
        modalLink.parentElement.style.display = 'flex';
        modalLink.href = '#';
        modalLink.textContent = '📄 View full file';
    }
};

const closeModal = () => {
    modal.classList.remove('active');
    // Reset footer visibility for next modal opening
    modalLink.parentElement.style.display = 'flex';
};

// Search and Filter
const filterWriteups = () => {
    const searchTerm = searchInput.value.toLowerCase();
    
    let filtered = writeupsData.filter(writeup => {
        const matchesSearch = writeup.title.toLowerCase().includes(searchTerm) ||
                            writeup.description.toLowerCase().includes(searchTerm) ||
                            writeup.category.toLowerCase().includes(searchTerm);
        
        const matchesCategory = currentCategory === 'all' || writeup.category === currentCategory;
        
        return matchesSearch && matchesCategory;
    });

    renderWriteups(filtered);
};

// Filter by category
const filterByCategory = (category) => {
    // Hide About section if active
    aboutSection.style.display = 'none';
    filterSection.style.display = 'flex';
    writeupsGrid.style.display = 'grid';
    
    currentCategory = category;
    
    nav_links.forEach(link => {
        link.classList.remove('active');
        if (link.dataset.category === category) {
            link.classList.add('active');
        }
    });

    filterWriteups();
    closeMenu();
};

// Event Listeners
hamburger.addEventListener('click', toggleMenu);
themeToggle.addEventListener('click', toggleTheme);
modalClose.addEventListener('click', closeModal);
searchInput.addEventListener('input', filterWriteups);
totalCount.textContent = writeupsData.length;

nav_links.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const category = link.dataset.category;
        filterByCategory(category);
    });
});

modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        closeModal();
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
        closeMenu();
    }
});

// Close menu when clicking on links
document.addEventListener('click', (e) => {
    if (!e.target.closest('.header-container')) {
        if (nav.classList.contains('active')) {
            // closeMenu only if clicking outside header
        }
    }
});

// About Section Management
const aboutSection = document.getElementById('about');
const aboutLink = document.getElementById('aboutLink');
const filterSection = document.querySelector('.filter-section');

const showAbout = () => {
    writeupsGrid.style.display = 'none';
    filterSection.style.display = 'none';
    emptyState.style.display = 'none';
    aboutSection.style.display = 'block';
    
    // Reset nav styling
    nav_links.forEach(link => {
        link.classList.remove('active');
        if (link.id === 'aboutLink') {
            link.classList.add('active');
        }
    });
};

const hideAbout = () => {
    aboutSection.style.display = 'none';
    filterSection.style.display = 'flex';
    writeupsGrid.style.display = 'grid';
    
    // Reset nav styling
    nav_links.forEach(link => link.classList.remove('active'));
    nav_links[0].classList.add('active');
    currentCategory = 'all';
    renderWriteups();
};

aboutLink.addEventListener('click', (e) => {
    e.preventDefault();
    showAbout();
    closeMenu();
});

// Initialize
initTheme();
renderWriteups();

// Set initial active category
nav_links[0].classList.add('active');
