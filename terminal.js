(function () {
    'use strict';

    // =========================================================================
    // 1. ANSI SGR RENDERER & HTML UTILITIES
    // =========================================================================
    const ANSI = {
        RESET: '\x1b[0m',
        BOLD: '\x1b[1m',
        DIM: '\x1b[2m',
        ITALIC: '\x1b[3m',
        UNDERLINE: '\x1b[4m',
        BLACK: '\x1b[30m',
        RED: '\x1b[31m',
        GREEN: '\x1b[32m',
        YELLOW: '\x1b[33m',
        BLUE: '\x1b[34m',
        MAGENTA: '\x1b[35m',
        CYAN: '\x1b[36m',
        WHITE: '\x1b[37m',
        BRIGHT_BLACK: '\x1b[90m',
        BRIGHT_RED: '\x1b[91m',
        BRIGHT_GREEN: '\x1b[92m',
        BRIGHT_YELLOW: '\x1b[93m',
        BRIGHT_BLUE: '\x1b[94m',
        BRIGHT_MAGENTA: '\x1b[95m',
        BRIGHT_CYAN: '\x1b[96m',
        BRIGHT_WHITE: '\x1b[97m',
        BG_RED: '\x1b[41m',
        BG_GREEN: '\x1b[42m',
        BG_YELLOW: '\x1b[43m',
        BG_BLUE: '\x1b[44m',
        BG_CYAN: '\x1b[46m'
    };

    const escapeHTML = (str) => {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    };

    const stripAnsi = (str) => String(str).replace(/\x1b\[[0-9;]*m/g, '');

    const ansiToHTML = (str) => {
        const input = String(str);
        const regex = /\x1b\[([0-9;]*)m/g;
        let result = '';
        let lastIndex = 0;
        let state = {
            bold: false,
            dim: false,
            italic: false,
            underline: false,
            inverse: false,
            fg: null,
            bg: null
        };

        const openSpan = () => {
            const classes = [];
            if (state.bold) classes.push('ansi-bold');
            if (state.dim) classes.push('ansi-dim');
            if (state.italic) classes.push('ansi-italic');
            if (state.underline) classes.push('ansi-underline');
            if (state.fg !== null) classes.push(`ansi-fg-${state.fg}`);
            if (state.bg !== null) classes.push(`ansi-bg-${state.bg}`);
            if (classes.length === 0 && !state.inverse) return '';
            const style = state.inverse ? ' style="filter: invert(1);"' : '';
            return `<span class="${classes.join(' ')}"${style}>`;
        };

        let spanOpen = false;
        let match;
        while ((match = regex.exec(input)) !== null) {
            if (match.index > lastIndex) {
                result += escapeHTML(input.slice(lastIndex, match.index));
            }
            if (spanOpen) {
                result += '</span>';
                spanOpen = false;
            }
            const codes = (match[1] || '0').split(';').map(n => parseInt(n || '0', 10));
            for (const code of codes) {
                if (code === 0) {
                    state = { bold: false, dim: false, italic: false, underline: false, inverse: false, fg: null, bg: null };
                } else if (code === 1) state.bold = true;
                else if (code === 2) state.dim = true;
                else if (code === 3) state.italic = true;
                else if (code === 4) state.underline = true;
                else if (code === 7) state.inverse = true;
                else if (code === 22) { state.bold = false; state.dim = false; }
                else if (code === 23) state.italic = false;
                else if (code === 24) state.underline = false;
                else if (code === 27) state.inverse = false;
                else if ((code >= 30 && code <= 37) || (code >= 90 && code <= 97)) state.fg = code;
                else if (code === 39) state.fg = null;
                else if ((code >= 40 && code <= 47) || (code >= 100 && code <= 107)) state.bg = code;
                else if (code === 49) state.bg = null;
            }
            const opener = openSpan();
            if (opener) {
                result += opener;
                spanOpen = true;
            }
            lastIndex = regex.lastIndex;
        }

        if (lastIndex < input.length) {
            result += escapeHTML(input.slice(lastIndex));
        }
        if (spanOpen) result += '</span>';
        return result;
    };

    // =========================================================================
    // 2. PURE JS CRYPTO HASHES (SHA-256 & MD5)
    // =========================================================================
    const sha256Hex = (str) => {
        const bytes = new TextEncoder().encode(String(str));
        const K = [
            0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
            0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
            0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
            0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
            0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
            0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
            0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
            0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
        ];
        const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
        const bitLen = bytes.length * 8;
        const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
        const buf = new Uint8Array(paddedLen);
        buf.set(bytes);
        buf[bytes.length] = 0x80;
        const view = new DataView(buf.buffer);
        view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
        view.setUint32(paddedLen - 4, bitLen >>> 0, false);

        const rotr = (x, n) => (x >>> n) | (x << (32 - n));
        const W = new Uint32Array(64);
        for (let off = 0; off < paddedLen; off += 64) {
            for (let i = 0; i < 16; i++) W[i] = view.getUint32(off + i * 4, false);
            for (let i = 16; i < 64; i++) {
                const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
                const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
                W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
            }
            let [a, b, c, d, e, f, g, h] = H;
            for (let i = 0; i < 64; i++) {
                const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
                const ch = (e & f) ^ (~e & g);
                const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
                const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
                const maj = (a & b) ^ (a & c) ^ (b & c);
                const temp2 = (S0 + maj) >>> 0;
                h = g; g = f; f = e; e = (d + temp1) >>> 0;
                d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
            }
            H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
            H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
            H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
            H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
        }
        return H.map(x => x.toString(16).padStart(8, '0')).join('');
    };

    const md5Hex = (str) => {
        const bytes = new TextEncoder().encode(String(str));
        const bitLen = bytes.length * 8;
        const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
        const buf = new Uint8Array(paddedLen);
        buf.set(bytes);
        buf[bytes.length] = 0x80;
        const view = new DataView(buf.buffer);
        view.setUint32(paddedLen - 8, bitLen >>> 0, true);
        view.setUint32(paddedLen - 4, Math.floor(bitLen / 0x100000000), true);

        const s = [
            7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
            5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
            4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
            6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
        ];
        const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0);
        let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
        const rotl = (x, n) => ((x << n) | (x >>> (32 - n))) >>> 0;

        for (let off = 0; off < paddedLen; off += 64) {
            const M = Array.from({ length: 16 }, (_, i) => view.getUint32(off + i * 4, true));
            let A = a0, B = b0, C = c0, D = d0;
            for (let i = 0; i < 64; i++) {
                let F, g;
                if (i < 16) { F = (B & C) | (~B & D); g = i; }
                else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
                else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
                else { F = C ^ (B | ~D); g = (7 * i) % 16; }
                F = (F + A + K[i] + M[g]) >>> 0;
                A = D; D = C; C = B;
                B = (B + rotl(F, s[i])) >>> 0;
            }
            a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0;
            c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
        }
        const toLE = (n) => {
            const b = [(n) & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff];
            return b.map(x => x.toString(16).padStart(2, '0')).join('');
        };
        return toLE(a0) + toLE(b0) + toLE(c0) + toLE(d0);
    };

    // =========================================================================
    // 3. SYSTEM STATE, PACKAGES, SERVICES & PROCESSES
    // =========================================================================
    const STORAGE_KEY = 'linux_webterm_state_v1';
    const THEMES = ['carbon', 'tokyo-night', 'gruvbox', 'dracula', 'nord', 'matrix', 'amber'];

    const APT_CATALOG = {
        'bash': { version: '5.2.21-2ubuntu4', size: 1480, section: 'shells', installed: true, bins: ['bash', 'sh'], desc: 'GNU Bourne Again SHell' },
        'coreutils': { version: '9.4-3ubuntu6', size: 7310, section: 'utils', installed: true, bins: ['ls', 'cat', 'cp', 'mv', 'rm', 'mkdir', 'rmdir', 'touch', 'ln', 'stat', 'chmod', 'chown', 'du', 'df', 'head', 'tail', 'sort', 'uniq', 'cut', 'tr', 'wc', 'tee', 'date', 'echo', 'printf', 'pwd', 'whoami', 'id', 'groups', 'uname', 'basename', 'dirname', 'realpath', 'readlink', 'basename', 'tac', 'nl', 'rev', 'base64', 'md5sum', 'sha256sum', 'yes', 'true', 'false', 'sleep', 'env', 'printenv', 'expr'], desc: 'GNU core utilities' },
        'grep': { version: '3.11-4build1', size: 465, section: 'utils', installed: true, bins: ['grep'], desc: 'GNU grep, egrep and fgrep' },
        'sed': { version: '4.9-2build1', size: 325, section: 'utils', installed: true, bins: ['sed'], desc: 'GNU stream editor for filtering/transforming text' },
        'gawk': { version: '1:5.2.1-2build3', size: 1120, section: 'interpreters', installed: true, bins: ['awk'], desc: 'GNU awk, a pattern scanning and processing language' },
        'findutils': { version: '4.9.0-5build1', size: 840, section: 'utils', installed: true, bins: ['find', 'xargs'], desc: 'utilities for finding files--find, xargs' },
        'diffutils': { version: '1:3.10-1build1', size: 612, section: 'utils', installed: true, bins: ['diff'], desc: 'File comparison utilities' },
        'tar': { version: '1.35+dfsg-3build1', size: 920, section: 'utils', installed: true, bins: ['tar'], desc: 'GNU version of the tar archiving utility' },
        'zip': { version: '3.0-13build1', size: 380, section: 'utils', installed: true, bins: ['zip'], desc: 'Archiver for .zip files' },
        'unzip': { version: '6.0-28ubuntu4', size: 310, section: 'utils', installed: true, bins: ['unzip'], desc: 'De-archiver for .zip files' },
        'nano': { version: '7.2-2ubuntu0.1', size: 880, section: 'editors', installed: true, bins: ['nano'], desc: 'small, friendly text editor inspired by Pico' },
        'vim': { version: '2:9.1.0016-1ubuntu7', size: 3920, section: 'editors', installed: true, bins: ['vim', 'vi'], desc: 'Vi IMproved - enhanced vi editor' },
        'git': { version: '1:2.43.0-1ubuntu7', size: 18420, section: 'vcs', installed: true, bins: ['git'], desc: 'fast, scalable, distributed revision control system' },
        'curl': { version: '8.5.0-2ubuntu10', size: 540, section: 'web', installed: true, bins: ['curl'], desc: 'command line tool for transferring data with URL syntax' },
        'wget': { version: '1.21.4-1ubuntu4', size: 960, section: 'web', installed: true, bins: ['wget'], desc: 'retrieves files from the web' },
        'openssh-client': { version: '1:9.6p1-3ubuntu13', size: 2890, section: 'net', installed: true, bins: ['ssh'], desc: 'secure shell (SSH) client, for secure access to remote machines' },
        'openssh-server': { version: '1:9.6p1-3ubuntu13', size: 1410, section: 'net', installed: true, bins: [], desc: 'secure shell (SSH) server, for secure access from remote machines' },
        'net-tools': { version: '2.10-0.1ubuntu4', size: 510, section: 'net', installed: true, bins: ['ifconfig', 'netstat'], desc: 'NET-3 networking toolkit' },
        'iproute2': { version: '6.1.0-1ubuntu6', size: 2240, section: 'net', installed: true, bins: ['ip', 'ss'], desc: 'networking and traffic control tools' },
        'iputils-ping': { version: '3:20240117-1build1', size: 112, section: 'net', installed: true, bins: ['ping'], desc: 'Tools to test the reachability of network hosts' },
        'dnsutils': { version: '1:9.18.28-0ubuntu0.24.04.1', size: 420, section: 'net', installed: true, bins: ['dig', 'nslookup'], desc: 'Clients provided with BIND 9' },
        'procps': { version: '2:4.0.4-4ubuntu3', size: 1560, section: 'admin', installed: true, bins: ['ps', 'top', 'free', 'uptime', 'kill', 'pkill', 'watch', 'w'], desc: '/proc file system utilities' },
        'sudo': { version: '1.9.15p5-3ubuntu5', size: 2180, section: 'admin', installed: true, bins: ['sudo'], desc: 'Provide limited super user privileges to specific users' },
        'apt': { version: '2.8.3', size: 4210, section: 'admin', installed: true, bins: ['apt', 'apt-get'], desc: 'commandline package manager' },
        'dpkg': { version: '1.22.6ubuntu6', size: 5890, section: 'admin', installed: true, bins: ['dpkg'], desc: 'Debian package management system' },
        'python3': { version: '3.12.3-0ubuntu2', size: 6420, section: 'python', installed: true, bins: ['python3'], desc: 'interactive high-level object-oriented language' },
        'nodejs': { version: '18.19.1+dfsg-6ubuntu5', size: 12450, section: 'javascript', installed: true, bins: ['node'], desc: 'evented I/O for V8 javascript - runtime executable' },
        'jq': { version: '1.7.1-3build1', size: 430, section: 'utils', installed: true, bins: ['jq'], desc: 'lightweight and flexible command-line JSON processor' },
        'tree': { version: '2.1.1-2ubuntu3', size: 125, section: 'utils', installed: true, bins: ['tree'], desc: 'displays an indented directory tree, in color' },
        'bc': { version: '1.07.1-3ubuntu4', size: 210, section: 'math', installed: true, bins: ['bc'], desc: 'GNU bc arbitrary precision calculator language' },
        'man-db': { version: '2.12.0-4build2', size: 2940, section: 'doc', installed: true, bins: ['man'], desc: 'tools for reading manual pages' },
        'less': { version: '590-2ubuntu2', size: 310, section: 'text', installed: true, bins: ['less', 'more'], desc: 'pager program similar to more' },
        'ufw': { version: '0.36.2-6', size: 840, section: 'admin', installed: true, bins: ['ufw'], desc: 'program for managing a Netfilter firewall' },
        'nginx': { version: '1.24.0-2ubuntu7', size: 1620, section: 'httpd', installed: true, bins: [], desc: 'small, powerful, scalable web/proxy server' },
        'systemd': { version: '255.4-1ubuntu8', size: 16800, section: 'admin', installed: true, bins: ['systemctl', 'journalctl', 'hostnamectl'], desc: 'system and service manager' },
        'lsb-release': { version: '12.0-2', size: 48, section: 'misc', installed: true, bins: ['lsb_release'], desc: 'Linux Standard Base version reporting utility' },
        'neofetch': { version: '7.1.0-4', size: 350, section: 'utils', installed: true, bins: ['neofetch'], desc: 'Shows Linux System Information with Distribution Logo' },
        'htop': { version: '3.3.0-4build1', size: 495, section: 'utils', installed: true, bins: ['htop'], desc: 'interactive processes viewer' },
        'cmatrix': { version: '2.0-6', size: 96, section: 'misc', installed: true, bins: ['cmatrix'], desc: 'simulates the display from "The Matrix"' },
        'util-linux': { version: '2.39.3-9ubuntu6', size: 4100, section: 'base', installed: true, bins: ['lscpu', 'lsblk', 'dmesg', 'cal', 'whereis', 'su'], desc: 'miscellaneous system utilities' },

        // Installable via apt install!
        'cowsay': { version: '3.03+dfsg2-8', size: 84, section: 'games', installed: false, bins: ['cowsay'], desc: 'configurable talking cow' },
        'figlet': { version: '2.2.5-3', size: 320, section: 'text', installed: false, bins: ['figlet'], desc: 'Make large character ASCII banners out of ordinary text' },
        'sl': { version: '5.02-1', size: 64, section: 'games', installed: false, bins: ['sl'], desc: 'Correct you if you type sl by mistake' },
        'fortune-mod': { version: '1:1.99.1-7.3', size: 185, section: 'games', installed: false, bins: ['fortune'], desc: 'provides fortune cookies on demand' },
        'nmap': { version: '7.94+git20230807.3be01efb1+dfsg-3build2', size: 22400, section: 'net', installed: false, bins: ['nmap'], desc: 'The Network Mapper' },
        'tmux': { version: '3.4-1ubuntu0.1', size: 1120, section: 'admin', installed: false, bins: ['tmux'], desc: 'terminal multiplexer' },
        'whois': { version: '5.5.22', size: 180, section: 'net', installed: false, bins: ['whois'], desc: 'intelligent WHOIS client' },
        'docker.io': { version: '24.0.7-0ubuntu4', size: 78500, section: 'admin', installed: false, bins: ['docker'], desc: 'Linux container runtime' },
        'redis-server': { version: '5:7.0.15-1build2', size: 4200, section: 'database', installed: false, bins: ['redis-cli'], desc: 'Persistent key-value database with network interface' },
        'ripgrep': { version: '14.1.0-1', size: 4120, section: 'utils', installed: false, bins: ['rg'], desc: 'Recursively searches directories for a regex pattern' }
    };

    const createInitialServices = () => ({
        'systemd-journald': { desc: 'Journal Service', active: true, enabled: true, pid: 312, mem: '24.2M', since: Date.now() },
        'ssh': { desc: 'OpenBSD Secure Shell server', active: true, enabled: true, pid: 742, mem: '6.8M', since: Date.now() },
        'nginx': { desc: 'A high performance web server and a reverse proxy server', active: true, enabled: true, pid: 891, mem: '14.4M', since: Date.now() },
        'cron': { desc: 'Regular background program processing daemon', active: true, enabled: true, pid: 688, mem: '3.1M', since: Date.now() },
        'ufw': { desc: 'Uncomplicated firewall', active: true, enabled: true, pid: 0, mem: '0B', since: Date.now() },
        'docker': { desc: 'Docker Application Container Engine', active: false, enabled: false, pid: 0, mem: '0B', since: null },
        'postgresql': { desc: 'PostgreSQL RDBMS', active: false, enabled: false, pid: 0, mem: '0B', since: null }
    });

    const createInitialProcesses = () => [
        { pid: 1, ppid: 0, user: 'root', cpu: 0.1, mem: 0.4, vsz: 168920, rss: 13240, tty: '?', stat: 'Ss', time: '0:02', cmd: '/sbin/init splash' },
        { pid: 2, ppid: 0, user: 'root', cpu: 0.0, mem: 0.0, vsz: 0, rss: 0, tty: '?', stat: 'S', time: '0:00', cmd: '[kthreadd]' },
        { pid: 312, ppid: 1, user: 'root', cpu: 0.2, mem: 0.6, vsz: 98420, rss: 24780, tty: '?', stat: 'Ss', time: '0:01', cmd: '/lib/systemd/systemd-journald', service: 'systemd-journald' },
        { pid: 365, ppid: 1, user: 'root', cpu: 0.0, mem: 0.2, vsz: 27400, rss: 6420, tty: '?', stat: 'Ss', time: '0:00', cmd: '/lib/systemd/systemd-udevd' },
        { pid: 688, ppid: 1, user: 'root', cpu: 0.0, mem: 0.1, vsz: 10240, rss: 3180, tty: '?', stat: 'Ss', time: '0:00', cmd: '/usr/sbin/cron -f -P', service: 'cron' },
        { pid: 742, ppid: 1, user: 'root', cpu: 0.0, mem: 0.2, vsz: 15840, rss: 6960, tty: '?', stat: 'Ss', time: '0:00', cmd: 'sshd: /usr/sbin/sshd -D [listener]', service: 'ssh' },
        { pid: 891, ppid: 1, user: 'root', cpu: 0.1, mem: 0.3, vsz: 55210, rss: 11200, tty: '?', stat: 'Ss', time: '0:00', cmd: 'nginx: master process /usr/sbin/nginx -g daemon on;', service: 'nginx' },
        { pid: 892, ppid: 891, user: 'www-data', cpu: 0.2, mem: 0.4, vsz: 55840, rss: 14740, tty: '?', stat: 'S', time: '0:01', cmd: 'nginx: worker process', service: 'nginx' },
        { pid: 1042, ppid: 742, user: 'user', cpu: 0.3, mem: 0.5, vsz: 18420, rss: 9840, tty: 'pts/0', stat: 'Ss', time: '0:00', cmd: '-bash' }
    ];

    // =========================================================================
    // 4. POSIX VIRTUAL FILESYSTEM (VFS)
    // =========================================================================
    const mkDir = (mode = 0o755, owner = 'root', group = 'root', children = {}) => ({
        type: 'dir', mode, owner, group, mtime: Date.now(), children
    });
    const mkFile = (content = '', mode = 0o644, owner = 'root', group = 'root') => ({
        type: 'file', mode, owner, group, mtime: Date.now(), content
    });
    const mkLink = (target, owner = 'root', group = 'root') => ({
        type: 'symlink', mode: 0o777, owner, group, mtime: Date.now(), target
    });

    const createInitialFS = (installedMap) => {
        const binChildren = {};
        const usrBinChildren = {};
        const coreBins = new Set(['bash', 'sh', 'ls', 'cat', 'cp', 'mv', 'rm', 'mkdir', 'rmdir', 'touch', 'ln', 'chmod', 'chown', 'pwd', 'echo', 'date', 'uname', 'grep', 'sed', 'df', 'ps', 'kill', 'sleep', 'true', 'false', 'tar', 'ip', 'ss', 'ping', 'su', 'hostname', 'dmesg', 'more']);
        for (const pkg of Object.values(installedMap)) {
            if (!pkg.installed) continue;
            for (const b of pkg.bins) {
                if (coreBins.has(b)) binChildren[b] = mkFile(`#!/bin/sh\n# ELF 64-bit LSB pie executable (${b})\n`, 0o755, 'root', 'root');
                else usrBinChildren[b] = mkFile(`#!/bin/sh\n# ELF 64-bit LSB pie executable (${b})\n`, 0o755, 'root', 'root');
            }
        }
        usrBinChildren['sudo'] = mkFile('#!/bin/sh\n# setuid root binary\n', 0o4755, 'root', 'root');
        usrBinChildren['passwd'] = mkFile('#!/bin/sh\n# setuid root binary\n', 0o4755, 'root', 'root');
        usrBinChildren['clear'] = mkFile('#!/bin/sh\n', 0o755, 'root', 'root');
        usrBinChildren['history'] = mkFile('#!/bin/sh\n', 0o755, 'root', 'root');

        return mkDir(0o755, 'root', 'root', {
            bin: mkDir(0o755, 'root', 'root', binChildren),
            sbin: mkDir(0o755, 'root', 'root', {
                init: mkFile('# systemd init\n', 0o755, 'root', 'root'),
                ifconfig: mkFile('# net-tools\n', 0o755, 'root', 'root'),
                reboot: mkFile('# reboot\n', 0o755, 'root', 'root'),
                shutdown: mkFile('# shutdown\n', 0o755, 'root', 'root'),
                ufw: mkFile('# uncomplicated firewall\n', 0o755, 'root', 'root')
            }),
            usr: mkDir(0o755, 'root', 'root', {
                bin: mkDir(0o755, 'root', 'root', usrBinChildren),
                sbin: mkDir(0o755, 'root', 'root', {
                    sshd: mkFile('# OpenSSH daemon\n', 0o755, 'root', 'root'),
                    nginx: mkFile('# nginx HTTP server\n', 0o755, 'root', 'root'),
                    cron: mkFile('# cron daemon\n', 0o755, 'root', 'root')
                }),
                local: mkDir(0o755, 'root', 'root', {
                    bin: mkDir(0o755, 'root', 'root', {})
                }),
                share: mkDir(0o755, 'root', 'root', {
                    doc: mkDir(0o755, 'root', 'root', {
                        'README.Debian': mkFile('Ubuntu 24.04.1 LTS (Noble Numbat) Documentation\n', 0o644, 'root', 'root')
                    })
                })
            }),
            etc: mkDir(0o755, 'root', 'root', {
                'os-release': mkFile(
                    'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nVERSION="24.04.1 LTS (Noble Numbat)"\nVERSION_CODENAME=noble\nID=ubuntu\nID_LIKE=debian\nHOME_URL="https://www.ubuntu.com/"\nSUPPORT_URL="https://help.ubuntu.com/"\nBUG_REPORT_URL="https://bugs.launchpad.net/ubuntu/"\n',
                    0o644, 'root', 'root'
                ),
                hostname: mkFile('linux\n', 0o644, 'root', 'root'),
                hosts: mkFile('127.0.0.1\tlocalhost\n127.0.1.1\tlinux\n::1\t\tlocalhost ip6-localhost ip6-loopback\nff02::1\t\tip6-allnodes\nff02::2\t\tip6-allrouters\n', 0o644, 'root', 'root'),
                passwd: mkFile(
                    'root:x:0:0:root:/root:/bin/bash\n' +
                    'daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\n' +
                    'bin:x:2:2:bin:/bin:/usr/sbin/nologin\n' +
                    'sys:x:3:3:sys:/dev:/usr/sbin/nologin\n' +
                    'www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\n' +
                    'sshd:x:106:65534::/run/sshd:/usr/sbin/nologin\n' +
                    'user:x:1000:1000:Arda Aktan,,,:/home/user:/bin/bash\n',
                    0o644, 'root', 'root'
                ),
                group: mkFile(
                    'root:x:0:\n' +
                    'adm:x:4:user\n' +
                    'sudo:x:27:user\n' +
                    'www-data:x:33:\n' +
                    'user:x:1000:\n',
                    0o644, 'root', 'root'
                ),
                shadow: mkFile('root:*:19842:0:99999:7:::\nuser:$y$j9T$x7qLp...:19842:0:99999:7:::\n', 0o640, 'root', 'shadow'),
                fstab: mkFile('# /etc/fstab: static file system information.\nUUID=7f8e9a12-4b3c-4d2e-9a1b-1c2d3e4f5a6b /               ext4    errors=remount-ro 0       1\ntmpfs                                     /tmp            tmpfs   defaults,nosuid,nodev 0 0\n', 0o644, 'root', 'root'),
                'resolv.conf': mkFile('# Generated by systemd-resolved\nnameserver 1.1.1.1\nnameserver 8.8.8.8\nsearch localdomain\n', 0o644, 'root', 'root'),
                shells: mkFile('/bin/sh\n/bin/bash\n/usr/bin/bash\n/bin/rbash\n', 0o644, 'root', 'root'),
                motd: mkFile('Welcome to Ubuntu 24.04.1 LTS (GNU/Linux 6.8.0-49-generic x86_64)\n', 0o644, 'root', 'root'),
                apt: mkDir(0o755, 'root', 'root', {
                    'sources.list': mkFile('deb http://archive.ubuntu.com/ubuntu noble main restricted universe multiverse\ndeb http://archive.ubuntu.com/ubuntu noble-updates main restricted universe multiverse\ndeb http://security.ubuntu.com/ubuntu noble-security main restricted universe multiverse\n', 0o644, 'root', 'root')
                }),
                ssh: mkDir(0o755, 'root', 'root', {
                    'sshd_config': mkFile('Port 22\nPermitRootLogin prohibit-password\nPubkeyAuthentication yes\nPasswordAuthentication yes\nSubsystem sftp /usr/lib/openssh/sftp-server\n', 0o644, 'root', 'root')
                })
            }),
            home: mkDir(0o755, 'root', 'root', {
                user: mkDir(0o755, 'user', 'user', {
                    '.bashrc': mkFile(
                        '# ~/.bashrc: executed by bash(1) for non-login shells.\n' +
                        'export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"\n' +
                        'export EDITOR=nano\n\n' +
                        'alias ll=\'ls -alF\'\n' +
                        'alias la=\'ls -A\'\n' +
                        'alias l=\'ls -CF\'\n' +
                        'alias ..=\'cd ..\'\n' +
                        'alias ...=\'cd ../..\'\n' +
                        'alias grep=\'grep --color=auto\'\n',
                        0o644, 'user', 'user'
                    ),
                    '.profile': mkFile('# ~/.profile: executed by the command interpreter for login shells.\nif [ -f "$HOME/.bashrc" ]; then\n    . "$HOME/.bashrc"\nfi\n', 0o644, 'user', 'user'),
                    '.bash_history': mkFile('ls -la\nuname -a\nneofetch\n', 0o600, 'user', 'user'),
                    'README.txt': mkFile(
                        'Linux Workstation (Ubuntu 24.04.1 LTS / GNU Bash 5.2)\n' +
                        '-----------------------------------------------------\n' +
                        'Home directory: /home/user\n' +
                        'Default sudo password: user\n\n' +
                        'Quick tips:\n' +
                        '  - Pipes, redirections (>, >>, <), variables, and $(subcommands) all work.\n' +
                        '  - Edit files with: nano <file>  or  vim <file>\n' +
                        '  - Read manuals with: man <command>  or  <cmd> | less\n' +
                        '  - Monitor system: top / htop / ps aux / free -h / df -h\n' +
                        '  - Install packages: sudo apt update && sudo apt install cowsay figlet\n' +
                        '  - Switch theme: theme <name> (carbon, tokyo-night, gruvbox, dracula, nord, matrix, amber)\n',
                        0o644, 'user', 'user'
                    ),
                    'old_name.txt': mkFile('This file can be moved or renamed with mv.\n', 0o644, 'user', 'user'),
                    projects: mkDir(0o755, 'user', 'user', {
                        'web_terminal.js': mkFile('// Linux Terminal Runtime\nconst shell = "/bin/bash";\nconsole.log("Running on", shell);\n', 0o644, 'user', 'user'),
                        'hello.sh': mkFile('#!/bin/bash\necho "Hello from $(whoami)@$(hostname)!"\necho "Current directory: $(pwd)"\necho "Kernel: $(uname -sr)"\n', 0o755, 'user', 'user'),
                        'hello.py': mkFile('#!/usr/bin/env python3\nimport os, sys\nprint("Python", sys.version.split()[0], "running on Linux")\nfor i in range(1, 4):\n    print(f"  step {i}: ok")\n', 0o755, 'user', 'user'),
                        'data.json': mkFile('{\n  "host": "linux",\n  "distro": "Ubuntu 24.04.1 LTS",\n  "shell": "bash",\n  "services": ["ssh", "nginx", "cron"],\n  "ports": [22, 80]\n}\n', 0o644, 'user', 'user'),
                        old_project: mkDir(0o755, 'user', 'user', {
                            'carljung.txt': mkFile('No tree, it is said, can grow to heaven unless its roots reach down to hell.\n', 0o644, 'user', 'user')
                        })
                    }),
                    documents: mkDir(0o755, 'user', 'user', {
                        'notes.txt': mkFile('Important! Drink water\nCheck nginx service logs\nBackup /home/user/projects\n', 0o644, 'user', 'user'),
                        'todo.md': mkFile('# Tasks\n- [x] Configure SSH daemon\n- [x] Verify nginx reverse proxy\n- [ ] Run system package upgrade\n', 0o644, 'user', 'user')
                    }),
                    Downloads: mkDir(0o755, 'user', 'user', {}),
                    Desktop: mkDir(0o755, 'user', 'user', {})
                })
            }),
            root: mkDir(0o700, 'root', 'root', {
                '.bashrc': mkFile('# ~/.bashrc for root\nexport PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"\n', 0o644, 'root', 'root'),
                'sysadmin_notes.txt': mkFile('Root access verified.\nFirewall (ufw) active: ports 22/tcp, 80/tcp open.\n', 0o600, 'root', 'root')
            }),
            tmp: mkDir(0o1777, 'root', 'root', {}),
            var: mkDir(0o755, 'root', 'root', {
                log: mkDir(0o755, 'root', 'root', {
                    syslog: mkFile(
                        'Dec  1 23:00:01 linux systemd[1]: Started systemd-journald.service - Journal Service.\n' +
                        'Dec  1 23:00:02 linux systemd[1]: Started ssh.service - OpenBSD Secure Shell server.\n' +
                        'Dec  1 23:00:02 linux systemd[1]: Started nginx.service - A high performance web server.\n' +
                        'Dec  1 23:00:03 linux cron[688]: (CRON) INFO (pidfile fd = 3)\n',
                        0o640, 'root', 'adm'
                    ),
                    'auth.log': mkFile(
                        'Dec  1 23:00:02 linux sshd[742]: Server listening on 0.0.0.0 port 22.\n' +
                        'Dec  1 23:00:05 linux login[1042]: pam_unix(login:session): session opened for user user(uid=1000)\n',
                        0o640, 'root', 'adm'
                    ),
                    'dpkg.log': mkFile(
                        '2026-12-01 23:00:01 startup archives unpack\n' +
                        '2026-12-01 23:00:02 status installed bash:amd64 5.2.21-2ubuntu4\n' +
                        '2026-12-01 23:00:02 status installed coreutils:amd64 9.4-3ubuntu6\n',
                        0o644, 'root', 'root'
                    )
                }),
                www: mkDir(0o755, 'root', 'root', {
                    html: mkDir(0o755, 'root', 'root', {
                        'index.html': mkFile(
                            '<!DOCTYPE html>\n<html>\n<head><title>Welcome to nginx!</title></head>\n<body>\n<h1>Welcome to nginx!</h1>\n<p>If you see this page, the nginx web server is successfully installed and working on linux.</p>\n</body>\n</html>\n',
                            0o644, 'www-data', 'www-data'
                        )
                    })
                })
            }),
            proc: mkDir(0o555, 'root', 'root', {}),
            dev: mkDir(0o755, 'root', 'root', {
                null: mkFile('', 0o666, 'root', 'root'),
                zero: mkFile('', 0o666, 'root', 'root'),
                random: mkFile('', 0o444, 'root', 'root'),
                urandom: mkFile('', 0o444, 'root', 'root'),
                tty: mkFile('', 0o666, 'root', 'root')
            })
        });
    };

    // =========================================================================
    // 5. STATE INITIALIZATION & PERSISTENCE
    // =========================================================================
    const clonePackages = () => {
        const out = {};
        for (const [k, v] of Object.entries(APT_CATALOG)) {
            out[k] = { ...v, bins: [...v.bins] };
        }
        return out;
    };

    const state = {
        user: 'user',
        userStack: [],
        cwd: '/home/user',
        oldPwd: '/home/user',
        hostname: 'linux',
        theme: 'carbon',
        bootTime: Date.now() - 420000,
        lastExitCode: 0,
        sudoTimestamp: 0,
        passwords: { user: 'user', root: 'root' },
        env: {
            USER: 'user',
            LOGNAME: 'user',
            HOME: '/home/user',
            PWD: '/home/user',
            OLDPWD: '/home/user',
            SHELL: '/bin/bash',
            TERM: 'xterm-256color',
            PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
            LANG: 'en_US.UTF-8',
            HOSTNAME: 'linux',
            EDITOR: 'nano',
            SHLVL: '1'
        },
        aliases: {
            ll: 'ls -alF',
            la: 'ls -A',
            l: 'ls -CF',
            '..': 'cd ..',
            '...': 'cd ../..',
            cls: 'clear',
            grep: 'grep --color=auto'
        },
        history: [],
        packages: clonePackages(),
        services: createInitialServices(),
        processes: createInitialProcesses(),
        nextPid: 1120,
        ufwEnabled: true,
        ufwRules: [
            { port: '22/tcp', action: 'ALLOW', from: 'Anywhere' },
            { port: '80/tcp', action: 'ALLOW', from: 'Anywhere' }
        ],
        fs: null,
        loggedOut: false
    };

    state.fs = createInitialFS(state.packages);

    let saveTimer = null;
    const saveState = () => {
        if (typeof localStorage === 'undefined') return;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
            try {
                const payload = {
                    fs: state.fs,
                    theme: state.theme,
                    hostname: state.hostname,
                    passwords: state.passwords,
                    history: state.history.slice(-300),
                    aliases: state.aliases,
                    packages: Object.fromEntries(
                        Object.entries(state.packages).map(([k, v]) => [k, v.installed])
                    ),
                    services: state.services,
                    ufwEnabled: state.ufwEnabled,
                    ufwRules: state.ufwRules
                };
                localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
            } catch (_) {
                // Ignore quota or private-mode errors
            }
        }, 120);
    };

    const loadState = () => {
        if (typeof localStorage === 'undefined') return;
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (parsed.fs && parsed.fs.type === 'dir' && parsed.fs.children) {
                state.fs = parsed.fs;
            }
            if (parsed.theme && THEMES.includes(parsed.theme)) state.theme = parsed.theme;
            if (parsed.hostname) {
                state.hostname = parsed.hostname;
                state.env.HOSTNAME = parsed.hostname;
            }
            if (parsed.passwords) state.passwords = { ...state.passwords, ...parsed.passwords };
            if (Array.isArray(parsed.history)) state.history = parsed.history;
            if (parsed.aliases && typeof parsed.aliases === 'object') state.aliases = parsed.aliases;
            if (parsed.packages && typeof parsed.packages === 'object') {
                for (const [pkg, inst] of Object.entries(parsed.packages)) {
                    if (state.packages[pkg]) state.packages[pkg].installed = Boolean(inst);
                }
            }
            if (parsed.services && typeof parsed.services === 'object') state.services = parsed.services;
            if (typeof parsed.ufwEnabled === 'boolean') state.ufwEnabled = parsed.ufwEnabled;
            if (Array.isArray(parsed.ufwRules)) state.ufwRules = parsed.ufwRules;
        } catch (_) {
            // Reset corrupted state silently
        }
    };

    // =========================================================================
    // 6. VFS OPERATIONS, DYNAMIC /proc, PERMISSIONS & GLOBBING
    // =========================================================================
    const getHomeForUser = (user) => (user === 'root' ? '/root' : `/home/${user}`);

    const getDynamicProcContent = (path) => {
        const upSec = Math.max(1, Math.floor((Date.now() - state.bootTime) / 1000));
        switch (path) {
            case '/proc/uptime':
                return `${upSec}.42 ${(upSec * 3.85).toFixed(2)}\n`;
            case '/proc/loadavg':
                return `0.14 0.18 0.12 1/${state.processes.length + 114} ${state.nextPid}\n`;
            case '/proc/version':
                return `Linux version 6.8.0-49-generic (buildd@lcy02-amd64-044) (x86_64-linux-gnu-gcc-13 (Ubuntu 13.2.0-23ubuntu4) 13.2.0, GNU ld (GNU Binutils for Ubuntu) 2.42) #49-Ubuntu SMP PREEMPT_DYNAMIC\n`;
            case '/proc/cpuinfo': {
                const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) ? navigator.hardwareConcurrency : 4;
                let out = '';
                for (let i = 0; i < Math.min(cores, 8); i++) {
                    out += `processor\t: ${i}\nvendor_id\t: GenuineIntel\ncpu family\t: 6\nmodel name\t: Intel(R) Core(TM) i7-13700H CPU @ 2.40GHz\ncpu MHz\t\t: 2400.000\ncache size\t: 24576 KB\ncpu cores\t: ${cores}\nflags\t\t: fpu vme de pse tsc msr pae mce cx8 apic sep mtrr pge mca cmov pat pse36 clflush mmx fxsr sse sse2 ss ht syscall nx rdtscp lm constant_tsc avx2\n\n`;
                }
                return out;
            }
            case '/proc/meminfo':
                return (
                    'MemTotal:        8142848 kB\n' +
                    'MemFree:         3891200 kB\n' +
                    'MemAvailable:    5912440 kB\n' +
                    'Buffers:          312400 kB\n' +
                    'Cached:          1984120 kB\n' +
                    'SwapCached:            0 kB\n' +
                    'SwapTotal:       2097148 kB\n' +
                    'SwapFree:        2097148 kB\n'
                );
            default:
                return null;
        }
    };

    const resolvePath = (rawTarget, cwd = state.cwd, user = state.user) => {
        if (!rawTarget || rawTarget === '.') return cwd;
        let target = String(rawTarget);
        if (target === '~' || target.startsWith('~/')) {
            target = getHomeForUser(user) + target.slice(1);
        } else if (target === '~root' || target.startsWith('~root/')) {
            target = '/root' + target.slice(5);
        } else if (target === '~user' || target.startsWith('~user/')) {
            target = '/home/user' + target.slice(5);
        }

        const base = target.startsWith('/') ? [] : cwd.split('/').filter(Boolean);
        const parts = target.split('/').filter(Boolean);
        for (const p of parts) {
            if (p === '.') continue;
            if (p === '..') {
                if (base.length > 0) base.pop();
            } else {
                base.push(p);
            }
        }
        return '/' + base.join('/');
    };

    const getNode = (absPath, followSymlinks = true, depth = 0) => {
        if (depth > 16) return { error: 'ELOOP' };
        if (absPath === '/proc' || absPath.startsWith('/proc/')) {
            if (absPath === '/proc') {
                return {
                    type: 'dir', mode: 0o555, owner: 'root', group: 'root', mtime: state.bootTime,
                    children: {
                        cpuinfo: mkFile(getDynamicProcContent('/proc/cpuinfo'), 0o444, 'root', 'root'),
                        meminfo: mkFile(getDynamicProcContent('/proc/meminfo'), 0o444, 'root', 'root'),
                        uptime: mkFile(getDynamicProcContent('/proc/uptime'), 0o444, 'root', 'root'),
                        version: mkFile(getDynamicProcContent('/proc/version'), 0o444, 'root', 'root'),
                        loadavg: mkFile(getDynamicProcContent('/proc/loadavg'), 0o444, 'root', 'root')
                    }
                };
            }
            const procText = getDynamicProcContent(absPath);
            if (procText !== null) {
                return mkFile(procText, 0o444, 'root', 'root');
            }
        }
        if (absPath === '/dev/urandom' || absPath === '/dev/random') {
            let s = '';
            for (let i = 0; i < 64; i++) s += String.fromCharCode(33 + Math.floor(Math.random() * 93));
            return mkFile(s, 0o444, 'root', 'root');
        }

        const parts = absPath.split('/').filter(Boolean);
        let curr = state.fs;
        for (let i = 0; i < parts.length; i++) {
            const part = parts[i];
            if (!curr || curr.type !== 'dir') return null;
            const next = curr.children[part];
            if (!next) return null;
            if (next.type === 'symlink' && (followSymlinks || i < parts.length - 1)) {
                const parentDir = '/' + parts.slice(0, i).join('/');
                const targetAbs = resolvePath(next.target, parentDir);
                const rest = parts.slice(i + 1).join('/');
                const fullTarget = rest ? resolvePath(rest, targetAbs) : targetAbs;
                return getNode(fullTarget, followSymlinks, depth + 1);
            }
            curr = next;
        }
        return curr;
    };

    const getParentAndName = (absPath) => {
        if (absPath === '/') return { parentPath: '/', parent: null, name: '' };
        const parts = absPath.split('/').filter(Boolean);
        const name = parts.pop();
        const parentPath = '/' + parts.join('/');
        const parent = getNode(parentPath, true);
        return { parentPath, parent, name };
    };

    const getUserGroups = (user) => (user === 'root' ? ['root'] : [user, 'sudo', 'adm']);

    // permBit: 4 = read, 2 = write, 1 = execute
    const checkPermission = (node, user, permBit) => {
        if (!node) return false;
        if (user === 'root') return true;
        const mode = node.mode & 0o777;
        const groups = getUserGroups(user);
        let bits;
        if (node.owner === user) bits = (mode >> 6) & 7;
        else if (groups.includes(node.group)) bits = (mode >> 3) & 7;
        else bits = mode & 7;
        return (bits & permBit) === permBit;
    };

    const formatMode = (node) => {
        const prefix = node.type === 'dir' ? 'd' : node.type === 'symlink' ? 'l' : '-';
        const m = node.mode & 0o7777;
        const tri = (shift, specialChar, specialMask) => {
            const r = (m >> (shift + 2)) & 1 ? 'r' : '-';
            const w = (m >> (shift + 1)) & 1 ? 'w' : '-';
            let x = (m >> shift) & 1 ? 'x' : '-';
            if (m & specialMask) {
                x = x === 'x' ? specialChar : specialChar.toUpperCase();
            }
            return r + w + x;
        };
        return prefix + tri(6, 's', 0o4000) + tri(3, 's', 0o2000) + tri(0, 't', 0o1000);
    };

    const formatLsDate = (ts) => {
        const d = new Date(ts || Date.now());
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const mon = months[d.getMonth()];
        const day = String(d.getDate()).padStart(2, ' ');
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        return `${mon} ${day} ${hh}:${mm}`;
    };

    const writeFile = (absPath, content, user = state.user, append = false) => {
        if (absPath === '/dev/null') return { ok: true };
        if (absPath === '/dev/tty') return { ok: true, toTTY: content };
        if (absPath.startsWith('/proc/')) return { ok: false, error: `${absPath}: Permission denied` };

        const existing = getNode(absPath, true);
        if (existing && existing.error === 'ELOOP') return { ok: false, error: `${absPath}: Too many levels of symbolic links` };
        if (existing) {
            if (existing.type === 'dir') return { ok: false, error: `${absPath}: Is a directory` };
            if (!checkPermission(existing, user, 2)) return { ok: false, error: `${absPath}: Permission denied` };
            existing.content = append ? existing.content + content : content;
            existing.mtime = Date.now();
            saveState();
            return { ok: true };
        }

        const { parent, name } = getParentAndName(absPath);
        if (!parent || parent.type !== 'dir') return { ok: false, error: `${absPath}: No such file or directory` };
        if (!checkPermission(parent, user, 2)) return { ok: false, error: `${absPath}: Permission denied` };

        parent.children[name] = mkFile(content, 0o644, user, user === 'root' ? 'root' : user);
        parent.mtime = Date.now();
        saveState();
        return { ok: true };
    };

    const mkdirVfs = (absPath, user = state.user, recursive = false, mode = 0o755) => {
        if (absPath === '/') return recursive ? { ok: true } : { ok: false, error: `mkdir: cannot create directory '/': File exists` };
        const parts = absPath.split('/').filter(Boolean);
        let curr = state.fs;
        let builtPath = '';
        for (let i = 0; i < parts.length; i++) {
            const part = parts[i];
            builtPath += '/' + part;
            const isLast = i === parts.length - 1;
            const next = curr.children[part];
            if (next) {
                if (next.type !== 'dir') {
                    return { ok: false, error: `mkdir: cannot create directory '${absPath}': File exists` };
                }
                if (isLast && !recursive) {
                    return { ok: false, error: `mkdir: cannot create directory '${absPath}': File exists` };
                }
                curr = next;
            } else {
                if (!isLast && !recursive) {
                    return { ok: false, error: `mkdir: cannot create directory '${absPath}': No such file or directory` };
                }
                if (!checkPermission(curr, user, 2)) {
                    return { ok: false, error: `mkdir: cannot create directory '${builtPath}': Permission denied` };
                }
                const newNode = mkDir(mode, user, user === 'root' ? 'root' : user, {});
                curr.children[part] = newNode;
                curr.mtime = Date.now();
                curr = newNode;
            }
        }
        saveState();
        return { ok: true };
    };

    const cloneNodeTree = (node, user = state.user) => {
        if (node.type === 'file') {
            return { ...node, mtime: Date.now(), owner: user, group: user === 'root' ? 'root' : user };
        }
        if (node.type === 'symlink') {
            return { ...node, mtime: Date.now() };
        }
        const children = {};
        for (const [k, v] of Object.entries(node.children)) {
            children[k] = cloneNodeTree(v, user);
        }
        return { ...node, mtime: Date.now(), owner: user, group: user === 'root' ? 'root' : user, children };
    };

    const removeNodeVfs = (absPath, user = state.user, recursive = false, force = false, noPreserveRoot = false) => {
        if (absPath === '/' && !noPreserveRoot) {
            return { ok: false, error: `rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe` };
        }
        const { parent, name } = getParentAndName(absPath);
        if (!parent || !parent.children[name]) {
            return force ? { ok: true } : { ok: false, error: `rm: cannot remove '${absPath}': No such file or directory` };
        }
        const target = parent.children[name];
        if (!checkPermission(parent, user, 2)) {
            return { ok: false, error: `rm: cannot remove '${absPath}': Permission denied` };
        }
        if (target.type === 'dir' && !recursive) {
            return { ok: false, error: `rm: cannot remove '${absPath}': Is a directory` };
        }
        delete parent.children[name];
        parent.mtime = Date.now();
        saveState();
        return { ok: true };
    };

    const copyNodeVfs = (srcAbs, dstAbs, user = state.user, recursive = false) => {
        const src = getNode(srcAbs, true);
        if (!src) return { ok: false, error: `cp: cannot stat '${srcAbs}': No such file or directory` };
        if (src.type === 'dir' && !recursive) {
            return { ok: false, error: `cp: -r not specified; omitting directory '${srcAbs}'` };
        }
        if (!checkPermission(src, user, 4)) {
            return { ok: false, error: `cp: cannot open '${srcAbs}' for reading: Permission denied` };
        }

        const dstExisting = getNode(dstAbs, true);
        let finalParentPath, finalName;
        if (dstExisting && dstExisting.type === 'dir') {
            finalParentPath = dstAbs;
            finalName = srcAbs.split('/').filter(Boolean).pop();
            if (src.type === 'dir' && (dstAbs === srcAbs || dstAbs.startsWith(srcAbs + '/'))) {
                return { ok: false, error: `cp: cannot copy a directory, '${srcAbs}', into itself, '${dstAbs}/${finalName}'` };
            }
        } else {
            const parts = dstAbs.split('/').filter(Boolean);
            finalName = parts.pop();
            finalParentPath = '/' + parts.join('/');
        }

        const finalParent = getNode(finalParentPath, true);
        if (!finalParent || finalParent.type !== 'dir') {
            return { ok: false, error: `cp: cannot create regular file '${dstAbs}': No such file or directory` };
        }
        if (!checkPermission(finalParent, user, 2)) {
            return { ok: false, error: `cp: cannot create '${dstAbs}': Permission denied` };
        }
        finalParent.children[finalName] = cloneNodeTree(src, user);
        finalParent.mtime = Date.now();
        saveState();
        return { ok: true };
    };

    const moveNodeVfs = (srcAbs, dstAbs, user = state.user) => {
        if (srcAbs === '/') return { ok: false, error: `mv: cannot move '/'` };
        const { parent: srcParent, name: srcName } = getParentAndName(srcAbs);
        if (!srcParent || !srcParent.children[srcName]) {
            return { ok: false, error: `mv: cannot stat '${srcAbs}': No such file or directory` };
        }
        const srcNode = srcParent.children[srcName];
        if (!checkPermission(srcParent, user, 2)) {
            return { ok: false, error: `mv: cannot move '${srcAbs}': Permission denied` };
        }

        const dstExisting = getNode(dstAbs, true);
        let targetParent, targetName, targetFullPath;
        if (dstExisting && dstExisting.type === 'dir') {
            targetParent = dstExisting;
            targetName = srcName;
            targetFullPath = dstAbs === '/' ? `/${srcName}` : `${dstAbs}/${srcName}`;
        } else {
            const p = getParentAndName(dstAbs);
            targetParent = p.parent;
            targetName = p.name;
            targetFullPath = dstAbs;
        }

        if (!targetParent || targetParent.type !== 'dir') {
            return { ok: false, error: `mv: cannot move '${srcAbs}' to '${dstAbs}': No such file or directory` };
        }
        if (!checkPermission(targetParent, user, 2)) {
            return { ok: false, error: `mv: cannot move '${srcAbs}' to '${dstAbs}': Permission denied` };
        }
        if (srcNode.type === 'dir' && (targetFullPath === srcAbs || targetFullPath.startsWith(srcAbs + '/'))) {
            return { ok: false, error: `mv: cannot move '${srcAbs}' to a subdirectory of itself, '${targetFullPath}'` };
        }

        delete srcParent.children[srcName];
        srcParent.mtime = Date.now();
        targetParent.children[targetName] = srcNode;
        srcNode.mtime = Date.now();
        targetParent.mtime = Date.now();
        saveState();
        return { ok: true };
    };

    const globToRegex = (pat) => {
        let re = '^';
        for (let i = 0; i < pat.length; i++) {
            const c = pat[i];
            if (c === '*') re += '.*';
            else if (c === '?') re += '.';
            else if ('\\^$.|+()[]{}'.includes(c)) re += '\\' + c;
            else re += c;
        }
        return new RegExp(re + '$');
    };

    const expandGlob = (pattern, cwd = state.cwd, user = state.user) => {
        if (!/[*?]/.test(pattern)) return [pattern];
        const slashIdx = pattern.lastIndexOf('/');
        const dirPart = slashIdx >= 0 ? pattern.slice(0, slashIdx) || '/' : '.';
        const filePat = slashIdx >= 0 ? pattern.slice(slashIdx + 1) : pattern;
        const dirAbs = resolvePath(dirPart, cwd, user);
        const dirNode = getNode(dirAbs, true);
        if (!dirNode || dirNode.type !== 'dir' || !checkPermission(dirNode, user, 4)) {
            return [pattern];
        }
        const re = globToRegex(filePat);
        const includeHidden = filePat.startsWith('.');
        const matches = Object.keys(dirNode.children)
            .filter(name => (includeHidden || !name.startsWith('.')) && re.test(name))
            .sort()
            .map(name => (slashIdx >= 0 ? (dirPart === '/' ? `/${name}` : `${dirPart}/${name}`) : name));
        return matches.length > 0 ? matches : [pattern];
    };

    const appendLog = (logPath, line) => {
        const node = getNode(logPath, true);
        if (node && node.type === 'file') {
            node.content += line + '\n';
            node.mtime = Date.now();
        }
    };

    const logTimestamp = () => {
        const d = new Date();
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const pad = (n) => String(n).padStart(2, '0');
        return `${months[d.getMonth()]} ${String(d.getDate()).padStart(2, ' ')} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    };

    // =========================================================================
    // 7. BASH LEXER, EXPANDER & PIPELINE PARSER
    // =========================================================================
    const expandHistoryLine = (line) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith('!')) return { expanded: line, changed: false };
        if (trimmed === '!!') {
            if (state.history.length === 0) return { error: 'bash: !!: event not found' };
            return { expanded: state.history[state.history.length - 1], changed: true };
        }
        const numMatch = trimmed.match(/^!(-?\d+)(.*)$/);
        if (numMatch) {
            const idx = parseInt(numMatch[1], 10);
            const pos = idx < 0 ? state.history.length + idx : idx - 1;
            if (pos < 0 || pos >= state.history.length) return { error: `bash: !${idx}: event not found` };
            return { expanded: state.history[pos] + numMatch[2], changed: true };
        }
        const prefixMatch = trimmed.match(/^!([^\s]+)(.*)$/);
        if (prefixMatch) {
            const needle = prefixMatch[1];
            for (let i = state.history.length - 1; i >= 0; i--) {
                if (state.history[i].startsWith(needle)) {
                    return { expanded: state.history[i] + prefixMatch[2], changed: true };
                }
            }
            return { error: `bash: !${needle}: event not found` };
        }
        return { expanded: line, changed: false };
    };

    const tokenizeBash = (input) => {
        const tokens = [];
        let i = 0;
        const len = input.length;

        const isOpChar = (ch) => ch === '|' || ch === '&' || ch === ';' || ch === '<' || ch === '>';

        while (i < len) {
            while (i < len && /\s/.test(input[i])) i++;
            if (i >= len) break;

            // Comment
            if (input[i] === '#') break;

            // Operators: &&, ||, >>, ;, |, >, <, 2>>, 2>, 2>&1
            if (input.startsWith('2>&1', i)) {
                tokens.push({ type: 'op', value: '2>&1' });
                i += 4;
                continue;
            }
            if (input.startsWith('2>>', i)) {
                tokens.push({ type: 'op', value: '2>>' });
                i += 3;
                continue;
            }
            if (input.startsWith('2>', i)) {
                tokens.push({ type: 'op', value: '2>' });
                i += 2;
                continue;
            }
            if (input.startsWith('&&', i) || input.startsWith('||', i) || input.startsWith('>>', i)) {
                tokens.push({ type: 'op', value: input.slice(i, i + 2) });
                i += 2;
                continue;
            }
            if (isOpChar(input[i])) {
                tokens.push({ type: 'op', value: input[i] });
                i++;
                continue;
            }

            // Word token (tracks segments for quoting)
            const segments = [];
            let currentSeg = '';
            let currentQuote = null; // null | "'" | '"'

            const flushSeg = () => {
                if (currentSeg.length > 0 || currentQuote !== null) {
                    segments.push({ text: currentSeg, quote: currentQuote });
                    currentSeg = '';
                }
            };

            while (i < len) {
                const ch = input[i];
                if (currentQuote === "'") {
                    if (ch === "'") {
                        flushSeg();
                        currentQuote = null;
                        i++;
                    } else {
                        currentSeg += ch;
                        i++;
                    }
                } else if (currentQuote === '"') {
                    if (ch === '"') {
                        flushSeg();
                        currentQuote = null;
                        i++;
                    } else if (ch === '\\' && i + 1 < len && ['"', '\\', '$', '`'].includes(input[i + 1])) {
                        currentSeg += input[i + 1];
                        i += 2;
                    } else {
                        currentSeg += ch;
                        i++;
                    }
                } else {
                    if (/\s/.test(ch) || isOpChar(ch)) break;
                    if (ch === "'" || ch === '"') {
                        if (currentSeg.length > 0) flushSeg();
                        currentQuote = ch;
                        i++;
                    } else if (ch === '\\' && i + 1 < len) {
                        currentSeg += input[i + 1];
                        i += 2;
                    } else {
                        currentSeg += ch;
                        i++;
                    }
                }
            }

            if (currentQuote !== null) {
                return { error: `bash: unexpected EOF while looking for matching \`${currentQuote}'` };
            }
            flushSeg();
            tokens.push({ type: 'word', segments });
        }

        return { tokens };
    };

    const evalArithmetic = (expr, env) => {
        const replaced = expr.replace(/\b[A-Za-z_][A-Za-z0-9_]*\b/g, (name) => {
            const v = env[name];
            return v !== undefined && /^-?\d+$/.test(String(v).trim()) ? String(v).trim() : '0';
        });
        if (!/^[\d\s+\-*/%()<>!=&|^~]+$/.test(replaced)) {
            return 0;
        }
        try {
            const val = Function(`"use strict"; return (${replaced});`)();
            return typeof val === 'number' && Number.isFinite(val) ? Math.trunc(val) : (val ? 1 : 0);
        } catch (_) {
            return 0;
        }
    };

    const expandVariablesAndSub = async (text, env, positionalArgs = []) => {
        let out = '';
        let i = 0;
        while (i < text.length) {
            if (text[i] === '$' && i + 1 < text.length) {
                // $(( ... )) arithmetic
                if (text.startsWith('$((', i)) {
                    let depth = 2;
                    let j = i + 3;
                    while (j < text.length && depth > 0) {
                        if (text[j] === '(') depth++;
                        else if (text[j] === ')') depth--;
                        j++;
                    }
                    if (depth === 0 && text[j - 1] === ')' && text[j - 2] === ')') {
                        const inner = text.slice(i + 3, j - 2);
                        const expandedInner = await expandVariablesAndSub(inner, env, positionalArgs);
                        out += String(evalArithmetic(expandedInner, env));
                        i = j;
                        continue;
                    }
                }
                // $( ... ) command substitution
                if (text.startsWith('$(', i)) {
                    let depth = 1;
                    let j = i + 2;
                    while (j < text.length && depth > 0) {
                        if (text[j] === '(') depth++;
                        else if (text[j] === ')') depth--;
                        j++;
                    }
                    if (depth === 0) {
                        const subCmd = text.slice(i + 2, j - 1);
                        const subRes = await runCommandLine(subCmd, { captureOnly: true, env });
                        out += subRes.stdout.replace(/\n+$/, '');
                        i = j;
                        continue;
                    }
                }
                // ${VAR} or ${VAR:-default}
                if (text[i + 1] === '{') {
                    const closeIdx = text.indexOf('}', i + 2);
                    if (closeIdx !== -1) {
                        const expr = text.slice(i + 2, closeIdx);
                        const defMatch = expr.match(/^([A-Za-z_][A-Za-z0-9_]*):-(.*)$/);
                        if (defMatch) {
                            const val = getVarValue(defMatch[1], env, positionalArgs);
                            out += val ? val : defMatch[2];
                        } else {
                            out += getVarValue(expr, env, positionalArgs);
                        }
                        i = closeIdx + 1;
                        continue;
                    }
                }
                // Special single-char vars: $?, $$, $#, $@, $0..$9
                const nextCh = text[i + 1];
                if ('?$#@0123456789'.includes(nextCh)) {
                    out += getVarValue(nextCh, env, positionalArgs);
                    i += 2;
                    continue;
                }
                // $NAME
                const varMatch = text.slice(i + 1).match(/^[A-Za-z_][A-Za-z0-9_]*/);
                if (varMatch) {
                    out += getVarValue(varMatch[0], env, positionalArgs);
                    i += 1 + varMatch[0].length;
                    continue;
                }
            }
            // Backtick `...` command substitution
            if (text[i] === '`') {
                const closeIdx = text.indexOf('`', i + 1);
                if (closeIdx !== -1) {
                    const subCmd = text.slice(i + 1, closeIdx);
                    const subRes = await runCommandLine(subCmd, { captureOnly: true, env });
                    out += subRes.stdout.replace(/\n+$/, '');
                    i = closeIdx + 1;
                    continue;
                }
            }
            out += text[i];
            i++;
        }
        return out;
    };

    const getVarValue = (name, env, positionalArgs = []) => {
        if (name === '?') return String(state.lastExitCode);
        if (name === '$') return '1042';
        if (name === 'RANDOM') return String(Math.floor(Math.random() * 32768));
        if (name === 'SECONDS') return String(Math.floor((Date.now() - state.bootTime) / 1000));
        if (name === '#') return String(positionalArgs.length);
        if (name === '@' || name === '*') return positionalArgs.join(' ');
        if (name === '0') return 'bash';
        if (/^[1-9]$/.test(name)) return positionalArgs[parseInt(name, 10) - 1] || '';
        return env[name] !== undefined ? String(env[name]) : '';
    };

    const expandWordToken = async (token, env, positionalArgs = [], allowGlob = true) => {
        let combined = '';
        let hasGlobableUnquoted = false;
        for (const seg of token.segments) {
            if (seg.quote === "'") {
                combined += seg.text;
            } else if (seg.quote === '"') {
                combined += await expandVariablesAndSub(seg.text, env, positionalArgs);
            } else {
                let txt = seg.text;
                if (combined === '' && (txt === '~' || txt.startsWith('~/'))) {
                    txt = getHomeForUser(state.user) + txt.slice(1);
                }
                const expanded = await expandVariablesAndSub(txt, env, positionalArgs);
                if (/[*?]/.test(expanded)) hasGlobableUnquoted = true;
                combined += expanded;
            }
        }
        if (allowGlob && hasGlobableUnquoted) {
            return expandGlob(combined, state.cwd, state.user);
        }
        return [combined];
    };

    const parseCommandList = (tokens) => {
        const list = [];
        let currentPipeline = [];
        let currentCmdTokens = [];

        const pushPipeline = (connector) => {
            if (currentCmdTokens.length > 0) {
                currentPipeline.push(currentCmdTokens);
                currentCmdTokens = [];
            }
            if (currentPipeline.length > 0) {
                list.push({ pipeline: currentPipeline, nextOp: connector });
                currentPipeline = [];
            }
        };

        for (const tok of tokens) {
            if (tok.type === 'op' && tok.value === '|') {
                if (currentCmdTokens.length === 0) {
                    return { error: "bash: syntax error near unexpected token `|'" };
                }
                currentPipeline.push(currentCmdTokens);
                currentCmdTokens = [];
            } else if (tok.type === 'op' && (tok.value === '&&' || tok.value === '||' || tok.value === ';')) {
                if (currentCmdTokens.length === 0 && currentPipeline.length === 0 && tok.value !== ';') {
                    return { error: `bash: syntax error near unexpected token \`${tok.value}'` };
                }
                pushPipeline(tok.value);
            } else {
                currentCmdTokens.push(tok);
            }
        }
        pushPipeline(null);
        return { list };
    };


    // =========================================================================
    // 8. UI REFERENCES, PROMPTING, & ALTERNATE SCREEN APPS
    // =========================================================================
    const hasDOM = typeof document !== 'undefined';
    const dom = hasDOM ? {
        body: document.body,
        win: document.getElementById('terminal-window'),
        windowTitle: document.getElementById('window-title'),
        statusTty: document.getElementById('status-tty'),
        statusShell: document.getElementById('status-shell'),
        terminal: document.getElementById('terminal'),
        output: document.getElementById('output'),
        inputContainer: document.getElementById('input-container'),
        promptDisplay: document.getElementById('prompt-display'),
        commandInput: document.getElementById('command-input'),
        reverseSearchBar: document.getElementById('reverse-search-bar'),
        reverseSearchLabel: document.getElementById('reverse-search-label'),
        reverseSearchInput: document.getElementById('reverse-search-input'),
        altScreen: document.getElementById('alt-screen'),
        btnTheme: document.getElementById('btn-theme'),
        btnMaximize: document.getElementById('btn-maximize'),
        btnClear: document.getElementById('btn-clear')
    } : {};

    let activeAbort = null;
    let pendingPromptResolve = null;
    let altScreenCleanup = null;

    const applyTheme = (name) => {
        if (!THEMES.includes(name)) return false;
        state.theme = name;
        if (hasDOM) {
            document.documentElement.dataset.theme = name;
        }
        saveState();
        return true;
    };

    const getShortCwd = () => {
        const home = getHomeForUser(state.user);
        if (state.cwd === home) return '~';
        if (state.cwd.startsWith(home + '/')) return '~' + state.cwd.slice(home.length);
        return state.cwd;
    };

    const getPromptHTML = () => {
        const userClass = state.user === 'root' ? 'prompt-root' : 'prompt-user';
        const sigil = state.user === 'root' ? '#' : '$';
        const shortPath = escapeHTML(getShortCwd());
        return `<span class="${userClass}">${escapeHTML(state.user)}@${escapeHTML(state.hostname)}</span>:<span class="prompt-path">${shortPath}</span><span class="prompt-sigil">${sigil} </span>`;
    };

    const getPromptPlain = () => {
        const sigil = state.user === 'root' ? '#' : '$';
        return `${state.user}@${state.hostname}:${getShortCwd()}${sigil} `;
    };

    const updatePromptUI = (titleOverride = null) => {
        if (!hasDOM) return;
        if (dom.promptDisplay) dom.promptDisplay.innerHTML = getPromptHTML();
        if (dom.windowTitle) {
            dom.windowTitle.textContent = titleOverride || `${state.user}@${state.hostname}: ${getShortCwd()} — bash`;
        }
    };

    const printANSI = (text) => {
        if (!hasDOM || !dom.output) return;
        if (text === undefined || text === null || text === '') return;
        const lines = String(text).split('\n');
        // Avoid trailing empty div if text ends with \n
        if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
        const frag = document.createDocumentFragment();
        for (const line of lines) {
            const div = document.createElement('div');
            div.className = 'output-line';
            div.innerHTML = line === '' ? '&nbsp;' : ansiToHTML(line);
            frag.appendChild(div);
        }
        dom.output.appendChild(frag);
        dom.terminal.scrollTop = dom.terminal.scrollHeight;
    };

    const printPromptLine = (cmdText) => {
        if (!hasDOM || !dom.output) return;
        const div = document.createElement('div');
        div.className = 'output-line';
        div.innerHTML = getPromptHTML() + escapeHTML(cmdText);
        dom.output.appendChild(div);
        dom.terminal.scrollTop = dom.terminal.scrollHeight;
    };

    const setBusy = (busy) => {
        if (!hasDOM || !dom.inputContainer) return;
        dom.inputContainer.classList.toggle('hidden', busy);
        if (!busy && !isAltScreenActive() && dom.commandInput) {
            dom.commandInput.focus();
        }
    };

    const isAltScreenActive = () => hasDOM && dom.altScreen && dom.altScreen.classList.contains('active');

    const promptUser = (labelText, { hidden = false } = {}) => {
        if (!hasDOM) return Promise.resolve('');
        return new Promise((resolve) => {
            dom.inputContainer.classList.remove('hidden');
            dom.inputContainer.classList.toggle('password-mode', hidden);
            dom.promptDisplay.innerHTML = escapeHTML(labelText);
            dom.commandInput.value = '';
            dom.commandInput.focus();
            dom.terminal.scrollTop = dom.terminal.scrollHeight;

            pendingPromptResolve = (val) => {
                dom.inputContainer.classList.remove('password-mode');
                const div = document.createElement('div');
                div.className = 'output-line';
                div.innerHTML = escapeHTML(labelText) + (hidden ? '' : escapeHTML(val));
                dom.output.appendChild(div);
                dom.commandInput.value = '';
                pendingPromptResolve = null;
                resolve(val);
            };
        });
    };

    const sleepMs = (ms, signal) => new Promise((resolve) => {
        if (signal && signal.aborted) return resolve(false);
        const t = setTimeout(() => {
            if (signal) signal.removeEventListener('abort', onAbort);
            resolve(true);
        }, ms);
        const onAbort = () => {
            clearTimeout(t);
            resolve(false);
        };
        if (signal) signal.addEventListener('abort', onAbort, { once: true });
    });

    const closeAltScreen = () => {
        if (!hasDOM || !dom.altScreen) return;
        if (altScreenCleanup) {
            altScreenCleanup();
            altScreenCleanup = null;
        }
        dom.altScreen.classList.remove('active');
        dom.altScreen.setAttribute('aria-hidden', 'true');
        dom.altScreen.innerHTML = '';
        updatePromptUI();
        setBusy(false);
        if (dom.commandInput) dom.commandInput.focus();
    };

    // --- Alternate Screen App: Pager (less / more / man) ---
    const openPager = (text, title = 'less', isAnsi = false) => {
        if (!hasDOM) return Promise.resolve(0);
        return new Promise((resolve) => {
            dom.altScreen.innerHTML = '';
            dom.altScreen.classList.add('active');
            dom.altScreen.setAttribute('aria-hidden', 'false');
            updatePromptUI(`${title} — pager`);

            const contentDiv = document.createElement('div');
            contentDiv.className = 'pager-content';
            contentDiv.tabIndex = 0;

            const bar = document.createElement('div');
            bar.className = 'pager-bar';
            const barLeft = document.createElement('span');
            const barRight = document.createElement('span');
            barRight.textContent = 'q:quit  /:search  n:next  j/k/Space:scroll';
            bar.appendChild(barLeft);
            bar.appendChild(barRight);

            dom.altScreen.appendChild(contentDiv);
            dom.altScreen.appendChild(bar);

            const plainText = stripAnsi(text);
            let searchTerm = '';
            let matchIndices = [];
            let currentMatch = -1;

            const renderContent = () => {
                if (searchTerm) {
                    const escaped = escapeHTML(plainText);
                    const safeTerm = escapeHTML(searchTerm).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                    const re = new RegExp(safeTerm, 'gi');
                    let count = 0;
                    contentDiv.innerHTML = escaped.replace(re, (m) => {
                        count++;
                        return `<mark class="pager-highlight" data-match="${count - 1}">${m}</mark>`;
                    });
                    matchIndices = Array.from(contentDiv.querySelectorAll('mark.pager-highlight'));
                    barLeft.textContent = `${title} (/${searchTerm}: ${matchIndices.length} matches)`;
                } else {
                    contentDiv.innerHTML = isAnsi ? ansiToHTML(text) : escapeHTML(text);
                    barLeft.textContent = `:${title} (END) — press q to quit`;
                }
            };

            const jumpMatch = (dir = 1) => {
                if (matchIndices.length === 0) return;
                currentMatch = (currentMatch + dir + matchIndices.length) % matchIndices.length;
                matchIndices[currentMatch].scrollIntoView({ block: 'center' });
            };

            renderContent();
            contentDiv.focus();

            let searching = false;
            const onKeyDown = (e) => {
                if (searching) return;
                if (e.key === 'q' || e.key === 'Q' || (e.ctrlKey && e.key.toLowerCase() === 'c')) {
                    e.preventDefault();
                    closeAltScreen();
                    resolve(0);
                } else if (e.key === 'ArrowDown' || e.key === 'j') {
                    e.preventDefault();
                    contentDiv.scrollTop += 24;
                } else if (e.key === 'ArrowUp' || e.key === 'k') {
                    e.preventDefault();
                    contentDiv.scrollTop -= 24;
                } else if (e.key === ' ' || e.key === 'PageDown') {
                    e.preventDefault();
                    contentDiv.scrollTop += contentDiv.clientHeight * 0.85;
                } else if (e.key === 'b' || e.key === 'PageUp') {
                    e.preventDefault();
                    contentDiv.scrollTop -= contentDiv.clientHeight * 0.85;
                } else if (e.key === 'g') {
                    e.preventDefault();
                    contentDiv.scrollTop = 0;
                } else if (e.key === 'G') {
                    e.preventDefault();
                    contentDiv.scrollTop = contentDiv.scrollHeight;
                } else if (e.key === '/') {
                    e.preventDefault();
                    searching = true;
                    barLeft.innerHTML = '/';
                    const inp = document.createElement('input');
                    inp.className = 'pager-search-input';
                    inp.value = searchTerm;
                    barLeft.appendChild(inp);
                    inp.focus();
                    inp.addEventListener('keydown', (ev) => {
                        if (ev.key === 'Enter') {
                            ev.preventDefault();
                            searchTerm = inp.value;
                            searching = false;
                            currentMatch = -1;
                            renderContent();
                            jumpMatch(1);
                            contentDiv.focus();
                        } else if (ev.key === 'Escape') {
                            ev.preventDefault();
                            searching = false;
                            renderContent();
                            contentDiv.focus();
                        }
                    });
                } else if (e.key === 'n') {
                    e.preventDefault();
                    jumpMatch(1);
                } else if (e.key === 'N') {
                    e.preventDefault();
                    jumpMatch(-1);
                }
            };

            document.addEventListener('keydown', onKeyDown);
            altScreenCleanup = () => document.removeEventListener('keydown', onKeyDown);
        });
    };

    // --- Alternate Screen App: GNU nano ---
    const openNano = (fileArg) => {
        if (!hasDOM) return Promise.resolve(0);
        return new Promise((resolve) => {
            let targetPath = fileArg ? resolvePath(fileArg, state.cwd, state.user) : null;
            let initialContent = '';
            if (targetPath) {
                const node = getNode(targetPath, true);
                if (node && node.type === 'dir') {
                    printANSI(`${ANSI.BRIGHT_RED}nano: ${fileArg}: Is a directory${ANSI.RESET}`);
                    resolve(1);
                    return;
                }
                if (node && node.type === 'file') {
                    if (!checkPermission(node, state.user, 4)) {
                        printANSI(`${ANSI.BRIGHT_RED}nano: ${fileArg}: Permission denied${ANSI.RESET}`);
                        resolve(1);
                        return;
                    }
                    initialContent = node.content;
                }
            }

            let modified = false;
            let cutBuffer = '';
            let activePrompt = null;

            dom.altScreen.innerHTML = '';
            dom.altScreen.classList.add('active');
            dom.altScreen.setAttribute('aria-hidden', 'false');

            const header = document.createElement('div');
            header.className = 'alt-header-bar';
            const headerLeft = document.createElement('span');
            const headerCenter = document.createElement('span');
            const headerRight = document.createElement('span');
            header.append(headerLeft, headerCenter, headerRight);

            const textarea = document.createElement('textarea');
            textarea.className = 'nano-editor';
            textarea.value = initialContent;
            textarea.spellcheck = false;

            const statusBar = document.createElement('div');
            statusBar.className = 'nano-status';

            const shortcuts = document.createElement('div');
            shortcuts.className = 'nano-shortcuts';
            const legend = [
                ['^G', 'Help'], ['^O', 'Write Out'], ['^W', 'Where Is'],
                ['^K', 'Cut'], ['^U', 'Paste'], ['^X', 'Exit']
            ];
            for (const [k, label] of legend) {
                const item = document.createElement('div');
                item.innerHTML = `<span class="nano-key">${k}</span>${label}`;
                shortcuts.appendChild(item);
            }

            dom.altScreen.append(header, textarea, statusBar, shortcuts);

            const refreshHeader = () => {
                const nameLabel = targetPath ? targetPath.split('/').pop() : 'New Buffer';
                headerLeft.textContent = '  GNU nano 7.2';
                headerCenter.textContent = targetPath ? `File: ${nameLabel}` : 'New Buffer';
                headerRight.textContent = modified ? 'Modified  ' : '          ';
                updatePromptUI(`GNU nano 7.2 — ${nameLabel}`);
            };

            const setStatus = (msg) => {
                statusBar.textContent = msg;
            };

            refreshHeader();
            setStatus(targetPath && getNode(targetPath, true) ? `[ Read ${initialContent.split('\n').length} lines ]` : '[ New File ]');
            textarea.focus();

            textarea.addEventListener('input', () => {
                modified = true;
                refreshHeader();
            });

            const doSave = (savePath) => {
                const res = writeFile(savePath, textarea.value, state.user, false);
                if (!res.ok) {
                    setStatus(`[ Error writing ${savePath}: ${res.error} ]`);
                    return false;
                }
                targetPath = savePath;
                modified = false;
                refreshHeader();
                const lines = textarea.value.split('\n').length;
                setStatus(`[ Wrote ${lines} lines to ${savePath} ]`);
                return true;
            };

            const askInline = (promptText, defaultVal, cb) => {
                activePrompt = true;
                statusBar.innerHTML = '';
                const lbl = document.createElement('span');
                lbl.textContent = promptText;
                const inp = document.createElement('input');
                inp.className = 'nano-prompt-input';
                inp.value = defaultVal || '';
                statusBar.append(lbl, inp);
                inp.focus();
                inp.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        activePrompt = false;
                        const val = inp.value;
                        textarea.focus();
                        cb(val);
                    } else if (e.key === 'Escape' || (e.ctrlKey && e.key.toLowerCase() === 'c')) {
                        e.preventDefault();
                        activePrompt = false;
                        setStatus('[ Cancelled ]');
                        textarea.focus();
                    }
                });
            };

            const onKeyDown = (e) => {
                if (activePrompt) return;
                if (e.key === 'Tab') {
                    e.preventDefault();
                    const start = textarea.selectionStart;
                    const end = textarea.selectionEnd;
                    textarea.value = textarea.value.slice(0, start) + '    ' + textarea.value.slice(end);
                    textarea.selectionStart = textarea.selectionEnd = start + 4;
                    modified = true;
                    refreshHeader();
                    return;
                }
                if (!e.ctrlKey) return;
                const k = e.key.toLowerCase();
                if (k === 'o') {
                    e.preventDefault();
                    askInline('File Name to Write: ', targetPath || '', (name) => {
                        if (!name.trim()) { setStatus('[ Cancelled ]'); return; }
                        doSave(resolvePath(name.trim(), state.cwd, state.user));
                    });
                } else if (k === 'x') {
                    e.preventDefault();
                    if (!modified) {
                        closeAltScreen();
                        resolve(0);
                    } else {
                        askInline('Save modified buffer? (y/n): ', 'y', (ans) => {
                            const a = ans.trim().toLowerCase();
                            if (a === 'y' || a === 'yes') {
                                if (targetPath) {
                                    if (doSave(targetPath)) { closeAltScreen(); resolve(0); }
                                } else {
                                    askInline('File Name to Write: ', '', (name) => {
                                        if (name.trim() && doSave(resolvePath(name.trim(), state.cwd, state.user))) {
                                            closeAltScreen();
                                            resolve(0);
                                        }
                                    });
                                }
                            } else if (a === 'n' || a === 'no') {
                                closeAltScreen();
                                resolve(0);
                            } else {
                                setStatus('[ Cancelled ]');
                            }
                        });
                    }
                } else if (k === 'k') {
                    e.preventDefault();
                    const pos = textarea.selectionStart;
                    const val = textarea.value;
                    const lineStart = val.lastIndexOf('\n', pos - 1) + 1;
                    let lineEnd = val.indexOf('\n', pos);
                    if (lineEnd === -1) lineEnd = val.length;
                    else lineEnd += 1;
                    cutBuffer = val.slice(lineStart, lineEnd);
                    textarea.value = val.slice(0, lineStart) + val.slice(lineEnd);
                    textarea.selectionStart = textarea.selectionEnd = lineStart;
                    modified = true;
                    refreshHeader();
                    setStatus('[ Cut 1 line ]');
                } else if (k === 'u') {
                    e.preventDefault();
                    if (cutBuffer) {
                        const pos = textarea.selectionStart;
                        textarea.value = textarea.value.slice(0, pos) + cutBuffer + textarea.value.slice(pos);
                        textarea.selectionStart = textarea.selectionEnd = pos + cutBuffer.length;
                        modified = true;
                        refreshHeader();
                    }
                } else if (k === 'w') {
                    e.preventDefault();
                    askInline('Search: ', '', (term) => {
                        if (!term) return;
                        const from = textarea.selectionEnd;
                        let idx = textarea.value.indexOf(term, from);
                        if (idx === -1) idx = textarea.value.indexOf(term, 0);
                        if (idx !== -1) {
                            textarea.focus();
                            textarea.setSelectionRange(idx, idx + term.length);
                            setStatus(`[ Found "${term}" ]`);
                        } else {
                            setStatus(`[ "${term}" not found ]`);
                        }
                    });
                } else if (k === 'g') {
                    e.preventDefault();
                    setStatus('Shortcuts: ^O Write Out | ^X Exit | ^K Cut Line | ^U Paste | ^W Search');
                }
            };

            textarea.addEventListener('keydown', onKeyDown);
            altScreenCleanup = () => textarea.removeEventListener('keydown', onKeyDown);
        });
    };

    // --- Alternate Screen App: vi / vim ---
    const openVim = (fileArg) => {
        if (!hasDOM) return Promise.resolve(0);
        return new Promise((resolve) => {
            let targetPath = fileArg ? resolvePath(fileArg, state.cwd, state.user) : null;
            let content = '';
            if (targetPath) {
                const node = getNode(targetPath, true);
                if (node && node.type === 'dir') {
                    printANSI(`${ANSI.BRIGHT_RED}vim: ${fileArg}: Is a directory${ANSI.RESET}`);
                    resolve(1);
                    return;
                }
                if (node && node.type === 'file') {
                    if (!checkPermission(node, state.user, 4)) {
                        printANSI(`${ANSI.BRIGHT_RED}vim: ${fileArg}: Permission denied${ANSI.RESET}`);
                        resolve(1);
                        return;
                    }
                    content = node.content;
                }
            }

            let mode = 'NORMAL'; // NORMAL | INSERT | COMMAND
            let modified = false;
            let cmdBuf = '';
            let lastKey = '';

            dom.altScreen.innerHTML = '';
            dom.altScreen.classList.add('active');
            dom.altScreen.setAttribute('aria-hidden', 'false');

            const header = document.createElement('div');
            header.className = 'alt-header-bar';
            header.textContent = `VIM - Vi IMproved 9.1  (${targetPath || '[No Name]'})`;

            const textarea = document.createElement('textarea');
            textarea.className = 'nano-editor';
            textarea.value = content;
            textarea.readOnly = true;
            textarea.spellcheck = false;

            const statusBar = document.createElement('div');
            statusBar.className = 'nano-status';

            dom.altScreen.append(header, textarea, statusBar);
            updatePromptUI(`vim — ${targetPath ? targetPath.split('/').pop() : '[No Name]'}`);

            const updateStatus = (extra = '') => {
                if (mode === 'INSERT') statusBar.textContent = '-- INSERT --   (Press Esc for NORMAL mode)';
                else if (mode === 'COMMAND') statusBar.textContent = ':' + cmdBuf;
                else statusBar.textContent = extra || `"${targetPath || '[No Name]'}" ${modified ? '[+]' : ''}  (i:insert  :w:save  :q:quit  :wq:save&quit  dd:del line)`;
            };
            updateStatus();
            textarea.focus();

            const saveVim = (pathArg) => {
                const dest = pathArg ? resolvePath(pathArg, state.cwd, state.user) : targetPath;
                if (!dest) { updateStatus('E32: No file name'); return false; }
                const res = writeFile(dest, textarea.value, state.user, false);
                if (!res.ok) { updateStatus(`E212: ${res.error}`); return false; }
                targetPath = dest;
                modified = false;
                updateStatus(`"${dest}" ${textarea.value.split('\n').length}L written`);
                return true;
            };

            const onKeyDown = (e) => {
                if (mode === 'INSERT') {
                    if (e.key === 'Escape') {
                        e.preventDefault();
                        mode = 'NORMAL';
                        textarea.readOnly = true;
                        updateStatus();
                    } else {
                        modified = true;
                    }
                    return;
                }

                if (mode === 'COMMAND') {
                    e.preventDefault();
                    if (e.key === 'Escape') {
                        mode = 'NORMAL';
                        cmdBuf = '';
                        updateStatus();
                    } else if (e.key === 'Backspace') {
                        cmdBuf = cmdBuf.slice(0, -1);
                        if (cmdBuf === '') updateStatus(':');
                        else updateStatus();
                    } else if (e.key === 'Enter') {
                        const cmd = cmdBuf.trim();
                        mode = 'NORMAL';
                        cmdBuf = '';
                        if (cmd === 'q!') {
                            closeAltScreen();
                            resolve(0);
                        } else if (cmd === 'q') {
                            if (modified) updateStatus('E37: No write since last change (add ! to override)');
                            else { closeAltScreen(); resolve(0); }
                        } else if (cmd === 'w') {
                            saveVim();
                        } else if (cmd.startsWith('w ')) {
                            saveVim(cmd.slice(2).trim());
                        } else if (cmd === 'wq' || cmd === 'x') {
                            if (saveVim()) { closeAltScreen(); resolve(0); }
                        } else {
                            updateStatus(`E492: Not an editor command: ${cmd}`);
                        }
                    } else if (e.key.length === 1) {
                        cmdBuf += e.key;
                        updateStatus();
                    }
                    return;
                }

                // NORMAL mode
                if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
                e.preventDefault();
                if (e.key === 'i') {
                    mode = 'INSERT';
                    textarea.readOnly = false;
                    updateStatus();
                } else if (e.key === 'a') {
                    mode = 'INSERT';
                    textarea.readOnly = false;
                    textarea.selectionStart = textarea.selectionEnd = Math.min(textarea.value.length, textarea.selectionStart + 1);
                    updateStatus();
                } else if (e.key === 'o') {
                    mode = 'INSERT';
                    textarea.readOnly = false;
                    const pos = textarea.selectionStart;
                    const lineEnd = textarea.value.indexOf('\n', pos);
                    const insPos = lineEnd === -1 ? textarea.value.length : lineEnd;
                    textarea.value = textarea.value.slice(0, insPos) + '\n' + textarea.value.slice(insPos);
                    textarea.selectionStart = textarea.selectionEnd = insPos + 1;
                    modified = true;
                    updateStatus();
                } else if (e.key === ':') {
                    mode = 'COMMAND';
                    cmdBuf = '';
                    updateStatus();
                } else if (e.key === 'd' && lastKey === 'd') {
                    const pos = textarea.selectionStart;
                    const val = textarea.value;
                    const start = val.lastIndexOf('\n', pos - 1) + 1;
                    let end = val.indexOf('\n', pos);
                    end = end === -1 ? val.length : end + 1;
                    textarea.value = val.slice(0, start) + val.slice(end);
                    textarea.selectionStart = textarea.selectionEnd = start;
                    modified = true;
                    lastKey = '';
                    updateStatus();
                    return;
                } else if (e.key === 'h') {
                    textarea.selectionStart = textarea.selectionEnd = Math.max(0, textarea.selectionStart - 1);
                } else if (e.key === 'l') {
                    textarea.selectionStart = textarea.selectionEnd = Math.min(textarea.value.length, textarea.selectionStart + 1);
                } else if (e.key === 'G') {
                    textarea.selectionStart = textarea.selectionEnd = textarea.value.length;
                } else if (e.key === 'g' && lastKey === 'g') {
                    textarea.selectionStart = textarea.selectionEnd = 0;
                    lastKey = '';
                    return;
                }
                lastKey = e.key;
            };

            textarea.addEventListener('keydown', onKeyDown);
            altScreenCleanup = () => textarea.removeEventListener('keydown', onKeyDown);
        });
    };

    // --- Alternate Screen App: top / htop ---
    const openTop = (isHtop = false) => {
        if (!hasDOM) return Promise.resolve(0);
        return new Promise((resolve) => {
            dom.altScreen.innerHTML = '';
            dom.altScreen.classList.add('active');
            dom.altScreen.setAttribute('aria-hidden', 'false');
            updatePromptUI(`${isHtop ? 'htop' : 'top'} — ${state.user}@${state.hostname}`);

            const screen = document.createElement('div');
            screen.className = 'top-screen';
            const footer = document.createElement('div');
            footer.className = 'top-footer';
            footer.innerHTML = '<span>Keys: <b>q</b> Quit  <b>P</b> Sort CPU  <b>M</b> Sort MEM  <b>k</b> Kill PID</span><span>Refresh: 1.5s</span>';
            dom.altScreen.append(screen, footer);

            let sortBy = 'cpu';
            const render = () => {
                const nowStr = new Date().toTimeString().split(' ')[0];
                const upSec = Math.max(1, Math.floor((Date.now() - state.bootTime) / 1000));
                const upMin = Math.floor(upSec / 60);
                const cpuLoad = (0.8 + Math.random() * 2.4).toFixed(1);
                const sysLoad = (0.3 + Math.random() * 0.8).toFixed(2);
                const procs = state.processes.map(p => ({
                    ...p,
                    liveCpu: Math.max(0, p.cpu + (Math.random() - 0.4) * 0.4)
                }));
                procs.sort((a, b) => sortBy === 'mem' ? b.mem - a.mem : b.liveCpu - a.liveCpu);

                let text = '';
                if (isHtop) {
                    const bar = (pct, width = 22) => {
                        const fill = Math.min(width, Math.max(1, Math.round((pct / 100) * width)));
                        return `${ANSI.GREEN}${'|'.repeat(fill)}${ANSI.BRIGHT_BLACK}${' '.repeat(width - fill)}${ANSI.RESET}`;
                    };
                    text += `${ANSI.BOLD}  CPU [${bar(parseFloat(cpuLoad) * 6)} ${cpuLoad}%]   Tasks: ${procs.length}, 1 running${ANSI.RESET}\n`;
                    text += `${ANSI.BOLD}  Mem [${bar(27)} 2.15G/7.76G]   Load avg: 0.14 0.18 0.12${ANSI.RESET}\n`;
                    text += `${ANSI.BOLD}  Swp [${bar(0)}    0K/2.00G]   Uptime: 00:${String(upMin).padStart(2, '0')}:${String(upSec % 60).padStart(2, '0')}${ANSI.RESET}\n\n`;
                    text += `${ANSI.BG_CYAN}${ANSI.BLACK}  PID USER      PRI  NI  VIRT   RES   SHR S  CPU% MEM%   TIME+  Command                        ${ANSI.RESET}\n`;
                    for (const p of procs) {
                        text += `${String(p.pid).padStart(5)} ${p.user.padEnd(9)}  20   0 ${String(p.vsz).padStart(6)} ${String(p.rss).padStart(5)}  4120 ${p.stat[0]}  ${p.liveCpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)}  ${p.time.padStart(6)}  ${p.cmd}\n`;
                    }
                } else {
                    text += `top - ${nowStr} up ${upMin} min,  1 user,  load average: ${sysLoad}, 0.18, 0.12\n`;
                    text += `Tasks: ${procs.length} total,   1 running, ${procs.length - 1} sleeping,   0 stopped,   0 zombie\n`;
                    text += `%Cpu(s):  ${cpuLoad} us,  0.4 sy,  0.0 ni, ${(99.6 - parseFloat(cpuLoad)).toFixed(1)} id,  0.0 wa\n`;
                    text += `MiB Mem :   7952.0 total,   3800.0 free,   2201.4 used,   1950.6 buff/cache\n`;
                    text += `MiB Swap:   2048.0 total,   2048.0 free,      0.0 used.   5774.2 avail Mem\n\n`;
                    text += `${ANSI.BOLD}${ANSI.BG_BLUE}  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND                    ${ANSI.RESET}\n`;
                    for (const p of procs) {
                        text += `${String(p.pid).padStart(5)} ${p.user.padEnd(9)} 20   0 ${String(p.vsz).padStart(7)} ${String(p.rss).padStart(6)}   4120 ${p.stat[0]}  ${p.liveCpu.toFixed(1).padStart(4)}  ${p.mem.toFixed(1).padStart(4)}   ${p.time.padStart(7)} ${p.cmd}\n`;
                    }
                }
                screen.innerHTML = ansiToHTML(text);
            };

            render();
            const timer = setInterval(render, 1500);
            let killing = false;

            const onKeyDown = (e) => {
                if (killing) return;
                if (e.key === 'q' || e.key === 'Q' || (e.ctrlKey && e.key.toLowerCase() === 'c')) {
                    e.preventDefault();
                    closeAltScreen();
                    resolve(0);
                } else if (e.key === 'P') {
                    sortBy = 'cpu';
                    render();
                } else if (e.key === 'M') {
                    sortBy = 'mem';
                    render();
                } else if (e.key === 'k') {
                    e.preventDefault();
                    killing = true;
                    footer.innerHTML = '<span>PID to signal/kill: <input id="top-kill-inp" class="pager-search-input" style="width:100px"></span><span>Enter to send SIGTERM</span>';
                    const inp = document.getElementById('top-kill-inp');
                    inp.focus();
                    inp.addEventListener('keydown', (ev) => {
                        if (ev.key === 'Enter') {
                            const pid = parseInt(inp.value.trim(), 10);
                            if (pid > 2) {
                                const idx = state.processes.findIndex(p => p.pid === pid);
                                if (idx !== -1 && (state.user === 'root' || state.processes[idx].user === state.user)) {
                                    state.processes.splice(idx, 1);
                                }
                            }
                            killing = false;
                            footer.innerHTML = '<span>Keys: <b>q</b> Quit  <b>P</b> Sort CPU  <b>M</b> Sort MEM  <b>k</b> Kill PID</span><span>Refresh: 1.5s</span>';
                            render();
                        } else if (ev.key === 'Escape') {
                            killing = false;
                            footer.innerHTML = '<span>Keys: <b>q</b> Quit  <b>P</b> Sort CPU  <b>M</b> Sort MEM  <b>k</b> Kill PID</span><span>Refresh: 1.5s</span>';
                        }
                    });
                }
            };

            document.addEventListener('keydown', onKeyDown);
            altScreenCleanup = () => {
                clearInterval(timer);
                document.removeEventListener('keydown', onKeyDown);
            };
        });
    };

    // --- Alternate Screen App: watch ---
    const openWatch = (intervalSec, cmdStr) => {
        if (!hasDOM) return Promise.resolve(0);
        return new Promise((resolve) => {
            dom.altScreen.innerHTML = '';
            dom.altScreen.classList.add('active');
            dom.altScreen.setAttribute('aria-hidden', 'false');
            updatePromptUI(`watch -n ${intervalSec} ${cmdStr}`);

            const screen = document.createElement('div');
            screen.className = 'top-screen';
            const footer = document.createElement('div');
            footer.className = 'top-footer';
            footer.textContent = 'Press q or Ctrl+C to exit watch';
            dom.altScreen.append(screen, footer);

            const tick = async () => {
                const res = await runCommandLine(cmdStr, { captureOnly: true });
                const header = `Every ${intervalSec.toFixed(1)}s: ${cmdStr}    ${state.hostname}: ${new Date().toLocaleTimeString()}\n\n`;
                screen.innerHTML = ansiToHTML(header + res.stdout + res.stderr);
            };
            tick();
            const timer = setInterval(tick, Math.max(200, intervalSec * 1000));

            const onKeyDown = (e) => {
                if (e.key === 'q' || (e.ctrlKey && e.key.toLowerCase() === 'c')) {
                    e.preventDefault();
                    closeAltScreen();
                    resolve(0);
                }
            };
            document.addEventListener('keydown', onKeyDown);
            altScreenCleanup = () => {
                clearInterval(timer);
                document.removeEventListener('keydown', onKeyDown);
            };
        });
    };

    // --- Alternate Screen App: cmatrix ---
    const openCmatrix = () => {
        if (!hasDOM) return Promise.resolve(0);
        return new Promise((resolve) => {
            dom.altScreen.innerHTML = '<canvas id="matrix-canvas"></canvas>';
            dom.altScreen.classList.add('active');
            dom.altScreen.setAttribute('aria-hidden', 'false');
            updatePromptUI('cmatrix — Press q or Ctrl+C to exit');

            const canvas = document.getElementById('matrix-canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = dom.altScreen.clientWidth || 800;
            canvas.height = dom.altScreen.clientHeight || 500;

            const fontSize = 15;
            const cols = Math.floor(canvas.width / fontSize);
            const drops = Array.from({ length: cols }, () => Math.floor(Math.random() * -40));
            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%^&*()[]{}<>/?';

            const draw = () => {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = '#00ff66';
                ctx.font = `${fontSize}px monospace`;
                for (let i = 0; i < drops.length; i++) {
                    const ch = chars[Math.floor(Math.random() * chars.length)];
                    ctx.fillText(ch, i * fontSize, drops[i] * fontSize);
                    if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
                        drops[i] = 0;
                    }
                    drops[i]++;
                }
            };
            const timer = setInterval(draw, 45);
            const onKeyDown = (e) => {
                if (e.key === 'q' || e.key === 'Escape' || (e.ctrlKey && e.key.toLowerCase() === 'c')) {
                    e.preventDefault();
                    closeAltScreen();
                    resolve(0);
                }
            };
            document.addEventListener('keydown', onKeyDown);
            altScreenCleanup = () => {
                clearInterval(timer);
                document.removeEventListener('keydown', onKeyDown);
            };
        });
    };

    // =========================================================================
    // 9. MAN PAGES & COMMAND HELP METADATA
    // =========================================================================
    const MAN_PAGES = {
        ls: `LS(1)                            User Commands                           LS(1)\n\nNAME\n       ls - list directory contents\n\nSYNOPSIS\n       ls [OPTION]... [FILE]...\n\nDESCRIPTION\n       List information about the FILEs (the current directory by default).\n\n       -a, --all       do not ignore entries starting with .\n       -A              do not list implied . and ..\n       -l              use a long listing format\n       -h              with -l, print human readable sizes (e.g., 1K 234M)\n       -F              append indicator (one of */=>@|) to entries\n       -r              reverse order while sorting\n       -S              sort by file size, largest first\n       -t              sort by time, newest first\n       -R              list subdirectories recursively\n       -1              list one file per line`,
        cd: `CD(1)                        Bash Builtin Commands                       CD(1)\n\nNAME\n       cd - change the shell working directory\n\nSYNOPSIS\n       cd [dir]\n\nDESCRIPTION\n       Change the current directory to dir. The default dir is $HOME (~).\n       Use 'cd -' to switch back to $OLDPWD.`,
        grep: `GREP(1)                          User Commands                         GREP(1)\n\nNAME\n       grep - print lines that match patterns\n\nSYNOPSIS\n       grep [OPTION]... PATTERNS [FILE]...\n\nOPTIONS\n       -i              ignore case distinctions\n       -v              invert the sense of matching\n       -n              prefix each line of output with the 1-based line number\n       -c              suppress normal output; print count of matching lines\n       -l              print only names of FILEs with selected lines\n       -r, -R          search directories recursively\n       -E              interpret PATTERNS as extended regular expressions`,
        apt: `APT(8)                                APT                                APT(8)\n\nNAME\n       apt - command-line interface\n\nSYNOPSIS\n       apt [-y] {update | upgrade | install pkg... | remove pkg... |\n                 purge pkg... | search regex | show pkg... | list}\n\nDESCRIPTION\n       apt provides a high-level commandline interface for the package\n       management system on Debian and Ubuntu systems.`,
        git: `GIT(1)                            Git Manual                             GIT(1)\n\nNAME\n       git - the stupid content tracker\n\nSYNOPSIS\n       git <command> [<args>]\n\nCOMMANDS\n       init            Create an empty Git repository\n       status          Show the working tree status\n       add <path...>   Add file contents to the index\n       commit -m <msg> Record changes to the repository\n       log             Show commit logs\n       branch [name]   List or create branches\n       checkout <ref>  Switch branches\n       diff            Show changes between working tree and index`,
        sudo: `SUDO(8)                     System Manager's Manual                    SUDO(8)\n\nNAME\n       sudo - execute a command as another user\n\nSYNOPSIS\n       sudo [-i | -s | -k | -l] [command]\n\nDESCRIPTION\n       Default password for user 'user' is 'user'.\n       Credentials are cached for 5 minutes.`,
        systemctl: `SYSTEMCTL(1)                       systemctl                       SYSTEMCTL(1)\n\nNAME\n       systemctl - Control the systemd system and service manager\n\nSYNOPSIS\n       systemctl [status|start|stop|restart|enable|disable|list-units] [UNIT]`,
        nano: `NANO(1)                     General Commands Manual                    NANO(1)\n\nNAME\n       nano - Nano's ANOther editor\n\nSHORTCUTS\n       Ctrl+O  Write Out (save file)\n       Ctrl+X  Exit editor\n       Ctrl+K  Cut current line\n       Ctrl+U  Paste cut line\n       Ctrl+W  Search text`
    };

    // =========================================================================
    // 10. COMMAND REGISTRY (65+ POSIX & LINUX COMMANDS)
    // =========================================================================
    const formatSizeHuman = (bytes) => {
        if (bytes < 1024) return String(bytes);
        const units = ['K', 'M', 'G', 'T'];
        let u = -1;
        let v = bytes;
        while (v >= 1024 && u < units.length - 1) {
            v /= 1024;
            u++;
        }
        return (v < 10 ? v.toFixed(1) : Math.round(v)) + units[u];
    };

    const parseFlags = (args, shortWithValue = new Set()) => {
        const flags = new Set();
        const opts = {};
        const positional = [];
        let stopFlags = false;
        for (let i = 0; i < args.length; i++) {
            const a = args[i];
            if (!stopFlags && a === '--') {
                stopFlags = true;
            } else if (!stopFlags && a.startsWith('--') && a.length > 2) {
                const eq = a.indexOf('=');
                if (eq !== -1) {
                    flags.add(a.slice(2, eq));
                    opts[a.slice(2, eq)] = a.slice(eq + 1);
                } else {
                    flags.add(a.slice(2));
                }
            } else if (!stopFlags && a.startsWith('-') && a.length > 1) {
                for (let j = 1; j < a.length; j++) {
                    const ch = a[j];
                    flags.add(ch);
                    if (shortWithValue.has(ch)) {
                        const rest = a.slice(j + 1);
                        if (rest) opts[ch] = rest;
                        else if (i + 1 < args.length) opts[ch] = args[++i];
                        break;
                    }
                }
            } else {
                positional.push(a);
            }
        }
        return { flags, opts, positional };
    };

    const readInputsFromArgsOrStdin = (positional, ctx, cmdName) => {
        if (positional.length === 0 || (positional.length === 1 && positional[0] === '-')) {
            return { contents: [{ name: '-', text: ctx.stdin || '' }], errors: [] };
        }
        const contents = [];
        const errors = [];
        for (const p of positional) {
            if (p === '-') {
                contents.push({ name: '-', text: ctx.stdin || '' });
                continue;
            }
            const abs = resolvePath(p, ctx.cwd, ctx.user);
            const node = getNode(abs, true);
            if (!node) errors.push(`${cmdName}: ${p}: No such file or directory`);
            else if (node.type === 'dir') errors.push(`${cmdName}: ${p}: Is a directory`);
            else if (!checkPermission(node, ctx.user, 4)) errors.push(`${cmdName}: ${p}: Permission denied`);
            else contents.push({ name: p, text: node.content });
        }
        return { contents, errors };
    };

    const COMMANDS = {
        // ---- FILESYSTEM & NAVIGATION ----
        pwd: (ctx) => {
            ctx.stdout(ctx.cwd + '\n');
            return 0;
        },

        cd: (ctx) => {
            let target = ctx.args[0] || '~';
            if (target === '-') {
                target = state.oldPwd || ctx.cwd;
                ctx.stdout(target + '\n');
            }
            const abs = resolvePath(target, ctx.cwd, ctx.user);
            const node = getNode(abs, true);
            if (!node) {
                ctx.stderr(`bash: cd: ${ctx.args[0]}: No such file or directory\n`);
                return 1;
            }
            if (node.type !== 'dir') {
                ctx.stderr(`bash: cd: ${ctx.args[0]}: Not a directory\n`);
                return 1;
            }
            if (!checkPermission(node, ctx.user, 1)) {
                ctx.stderr(`bash: cd: ${ctx.args[0]}: Permission denied\n`);
                return 1;
            }
            state.oldPwd = state.cwd;
            state.cwd = abs;
            state.env.OLDPWD = state.oldPwd;
            state.env.PWD = state.cwd;
            return 0;
        },

        ls: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const showAll = flags.has('a') || flags.has('all');
            const showAlmostAll = flags.has('A');
            const longFmt = flags.has('l');
            const human = flags.has('h');
            const classify = flags.has('F');
            const reverse = flags.has('r');
            const sortSize = flags.has('S');
            const sortTime = flags.has('t');
            const onePerLine = flags.has('1') || ctx.isPiped;
            const recursive = flags.has('R');
            const useColor = !ctx.isPiped && !flags.has('color=never');

            const targets = positional.length ? positional : ['.'];
            let exitCode = 0;

            const colorName = (name, node) => {
                let suffix = '';
                if (classify) {
                    if (node.type === 'dir') suffix = '/';
                    else if (node.type === 'symlink') suffix = '@';
                    else if ((node.mode & 0o111) !== 0) suffix = '*';
                }
                if (!useColor) return name + suffix;
                if (node.type === 'dir') return `${ANSI.BOLD}${ANSI.BRIGHT_BLUE}${name}${ANSI.RESET}${suffix}`;
                if (node.type === 'symlink') return `${ANSI.BOLD}${ANSI.BRIGHT_CYAN}${name}${ANSI.RESET}${suffix}`;
                if ((node.mode & 0o111) !== 0) return `${ANSI.BOLD}${ANSI.BRIGHT_GREEN}${name}${ANSI.RESET}${suffix}`;
                return name + suffix;
            };

            const listDir = (dirAbs, displayLabel, showHeader) => {
                const dirNode = getNode(dirAbs, true);
                if (!dirNode) {
                    ctx.stderr(`ls: cannot access '${displayLabel}': No such file or directory\n`);
                    exitCode = 2;
                    return;
                }
                if (dirNode.type !== 'dir') {
                    if (longFmt) {
                        const sz = dirNode.content ? dirNode.content.length : 0;
                        const szStr = human ? formatSizeHuman(sz) : String(sz);
                        ctx.stdout(`${formatMode(dirNode)} 1 ${dirNode.owner.padEnd(6)} ${dirNode.group.padEnd(6)} ${szStr.padStart(6)} ${formatLsDate(dirNode.mtime)} ${colorName(displayLabel, dirNode)}\n`);
                    } else {
                        ctx.stdout(colorName(displayLabel, dirNode) + '\n');
                    }
                    return;
                }
                if (!checkPermission(dirNode, ctx.user, 4)) {
                    ctx.stderr(`ls: cannot open directory '${displayLabel}': Permission denied\n`);
                    exitCode = 2;
                    return;
                }

                if (showHeader) ctx.stdout(`${displayLabel}:\n`);
                let entries = Object.entries(dirNode.children).map(([name, node]) => ({ name, node }));
                if (!showAll && !showAlmostAll) entries = entries.filter(e => !e.name.startsWith('.'));

                entries.sort((a, b) => {
                    if (sortSize) {
                        const sa = a.node.type === 'file' ? a.node.content.length : 4096;
                        const sb = b.node.type === 'file' ? b.node.content.length : 4096;
                        return sb - sa;
                    }
                    if (sortTime) return (b.node.mtime || 0) - (a.node.mtime || 0);
                    return a.name.localeCompare(b.name);
                });
                if (reverse) entries.reverse();

                if (showAll) {
                    entries = [
                        { name: '.', node: dirNode },
                        { name: '..', node: dirNode },
                        ...entries
                    ];
                }

                if (longFmt) {
                    const totalBlocks = entries.reduce((acc, e) => acc + Math.ceil((e.node.type === 'file' ? e.node.content.length : 4096) / 1024), 0);
                    ctx.stdout(`total ${totalBlocks}\n`);
                    for (const e of entries) {
                        const sz = e.node.type === 'file' ? e.node.content.length : 4096;
                        const szStr = human ? formatSizeHuman(sz) : String(sz);
                        const linkTarget = e.node.type === 'symlink' ? ` -> ${e.node.target}` : '';
                        ctx.stdout(`${formatMode(e.node)} ${String(e.node.type === 'dir' ? 2 : 1).padStart(2)} ${e.node.owner.padEnd(6)} ${e.node.group.padEnd(6)} ${szStr.padStart(6)} ${formatLsDate(e.node.mtime)} ${colorName(e.name, e.node)}${linkTarget}\n`);
                    }
                } else if (onePerLine) {
                    for (const e of entries) ctx.stdout(colorName(e.name, e.node) + '\n');
                } else if (entries.length > 0) {
                    ctx.stdout(entries.map(e => colorName(e.name, e.node)).join('  ') + '\n');
                }

                if (recursive) {
                    for (const e of entries) {
                        if (e.name !== '.' && e.name !== '..' && e.node.type === 'dir') {
                            ctx.stdout('\n');
                            const subDisplay = displayLabel === '.' ? `./${e.name}` : (displayLabel === '/' ? `/${e.name}` : `${displayLabel}/${e.name}`);
                            listDir(dirAbs === '/' ? `/${e.name}` : `${dirAbs}/${e.name}`, subDisplay, true);
                        }
                    }
                }
            };

            targets.forEach((t, idx) => {
                if (idx > 0) ctx.stdout('\n');
                listDir(resolvePath(t, ctx.cwd, ctx.user), t, targets.length > 1 || recursive);
            });
            return exitCode;
        },

        tree: (ctx) => {
            const { flags, opts, positional } = parseFlags(ctx.args, new Set(['L']));
            const showAll = flags.has('a');
            const dirsOnly = flags.has('d');
            const maxDepth = opts.L ? parseInt(opts.L, 10) : Infinity;
            const target = positional[0] || '.';
            const startAbs = resolvePath(target, ctx.cwd, ctx.user);
            const rootNode = getNode(startAbs, true);
            if (!rootNode) {
                ctx.stderr(`${target} [error opening dir]\n`);
                return 1;
            }
            let dirCount = 0;
            let fileCount = 0;
            ctx.stdout(`${ANSI.BOLD}${ANSI.BRIGHT_BLUE}${target}${ANSI.RESET}\n`);

            const walk = (node, prefix, depth) => {
                if (depth >= maxDepth || node.type !== 'dir') return;
                let entries = Object.entries(node.children)
                    .filter(([name, n]) => (showAll || !name.startsWith('.')) && (!dirsOnly || n.type === 'dir'))
                    .sort((a, b) => a[0].localeCompare(b[0]));

                entries.forEach(([name, child], idx) => {
                    const isLast = idx === entries.length - 1;
                    const branch = isLast ? '└── ' : '├── ';
                    const nextPrefix = prefix + (isLast ? '    ' : '│   ');
                    if (child.type === 'dir') {
                        dirCount++;
                        ctx.stdout(`${prefix}${branch}${ANSI.BOLD}${ANSI.BRIGHT_BLUE}${name}${ANSI.RESET}\n`);
                        walk(child, nextPrefix, depth + 1);
                    } else {
                        fileCount++;
                        const colored = (child.mode & 0o111) ? `${ANSI.BRIGHT_GREEN}${name}${ANSI.RESET}` : name;
                        ctx.stdout(`${prefix}${branch}${colored}\n`);
                    }
                });
            };
            walk(rootNode, '', 0);
            ctx.stdout(`\n${dirCount} directories, ${fileCount} files\n`);
            return 0;
        },

        mkdir: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const recursive = flags.has('p');
            const verbose = flags.has('v');
            if (positional.length === 0) {
                ctx.stderr('mkdir: missing operand\n');
                return 1;
            }
            let code = 0;
            for (const p of positional) {
                const abs = resolvePath(p, ctx.cwd, ctx.user);
                const res = mkdirVfs(abs, ctx.user, recursive);
                if (!res.ok) {
                    ctx.stderr(res.error + '\n');
                    code = 1;
                } else if (verbose) {
                    ctx.stdout(`mkdir: created directory '${p}'\n`);
                }
            }
            return code;
        },

        rmdir: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            if (positional.length === 0) {
                ctx.stderr('rmdir: missing operand\n');
                return 1;
            }
            let code = 0;
            for (const p of positional) {
                const abs = resolvePath(p, ctx.cwd, ctx.user);
                const node = getNode(abs, false);
                if (!node) {
                    ctx.stderr(`rmdir: failed to remove '${p}': No such file or directory\n`);
                    code = 1;
                } else if (node.type !== 'dir') {
                    ctx.stderr(`rmdir: failed to remove '${p}': Not a directory\n`);
                    code = 1;
                } else if (Object.keys(node.children).length > 0) {
                    ctx.stderr(`rmdir: failed to remove '${p}': Directory not empty\n`);
                    code = 1;
                } else {
                    const res = removeNodeVfs(abs, ctx.user, true, false);
                    if (!res.ok) { ctx.stderr(res.error + '\n'); code = 1; }
                    else if (flags.has('v')) ctx.stdout(`rmdir: removing directory, '${p}'\n`);
                }
            }
            return code;
        },

        touch: (ctx) => {
            const { positional } = parseFlags(ctx.args);
            if (positional.length === 0) {
                ctx.stderr('touch: missing file operand\n');
                return 1;
            }
            let code = 0;
            for (const p of positional) {
                const abs = resolvePath(p, ctx.cwd, ctx.user);
                const existing = getNode(abs, true);
                if (existing) {
                    existing.mtime = Date.now();
                    saveState();
                } else {
                    const res = writeFile(abs, '', ctx.user, false);
                    if (!res.ok) {
                        ctx.stderr(`touch: cannot touch '${p}': ${res.error}\n`);
                        code = 1;
                    }
                }
            }
            return code;
        },

        cp: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const recursive = flags.has('r') || flags.has('R');
            const verbose = flags.has('v');
            if (positional.length < 2) {
                ctx.stderr('cp: missing file operand\n');
                return 1;
            }
            const dst = positional[positional.length - 1];
            const srcs = positional.slice(0, -1);
            const dstAbs = resolvePath(dst, ctx.cwd, ctx.user);
            const dstNode = getNode(dstAbs, true);
            if (srcs.length > 1 && (!dstNode || dstNode.type !== 'dir')) {
                ctx.stderr(`cp: target '${dst}' is not a directory\n`);
                return 1;
            }
            let code = 0;
            for (const src of srcs) {
                const res = copyNodeVfs(resolvePath(src, ctx.cwd, ctx.user), dstAbs, ctx.user, recursive);
                if (!res.ok) { ctx.stderr(res.error + '\n'); code = 1; }
                else if (verbose) ctx.stdout(`'${src}' -> '${dst}'\n`);
            }
            return code;
        },

        mv: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const verbose = flags.has('v');
            if (positional.length < 2) {
                ctx.stderr('mv: missing file operand\n');
                return 1;
            }
            const dst = positional[positional.length - 1];
            const srcs = positional.slice(0, -1);
            const dstAbs = resolvePath(dst, ctx.cwd, ctx.user);
            const dstNode = getNode(dstAbs, true);
            if (srcs.length > 1 && (!dstNode || dstNode.type !== 'dir')) {
                ctx.stderr(`mv: target '${dst}' is not a directory\n`);
                return 1;
            }
            let code = 0;
            for (const src of srcs) {
                const res = moveNodeVfs(resolvePath(src, ctx.cwd, ctx.user), dstAbs, ctx.user);
                if (!res.ok) { ctx.stderr(res.error + '\n'); code = 1; }
                else if (verbose) ctx.stdout(`renamed '${src}' -> '${dst}'\n`);
            }
            return code;
        },

        rm: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const recursive = flags.has('r') || flags.has('R');
            const force = flags.has('f');
            const verbose = flags.has('v');
            const noPreserveRoot = flags.has('no-preserve-root');
            if (positional.length === 0) {
                if (force) return 0;
                ctx.stderr('rm: missing operand\n');
                return 1;
            }
            let code = 0;
            for (const p of positional) {
                const abs = resolvePath(p, ctx.cwd, ctx.user);
                const res = removeNodeVfs(abs, ctx.user, recursive, force, noPreserveRoot);
                if (!res.ok) { ctx.stderr(res.error + '\n'); code = 1; }
                else if (verbose) ctx.stdout(`removed '${p}'\n`);
            }
            return code;
        },

        ln: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            if (positional.length < 2) {
                ctx.stderr('ln: missing file operand\n');
                return 1;
            }
            const [target, linkName] = positional;
            const linkAbs = resolvePath(linkName, ctx.cwd, ctx.user);
            const { parent, name } = getParentAndName(linkAbs);
            if (!parent || parent.type !== 'dir') {
                ctx.stderr(`ln: failed to create link '${linkName}': No such file or directory\n`);
                return 1;
            }
            if (parent.children[name] && !flags.has('f')) {
                ctx.stderr(`ln: failed to create link '${linkName}': File exists\n`);
                return 1;
            }
            if (flags.has('s')) {
                parent.children[name] = mkLink(target, ctx.user, ctx.user);
                saveState();
                return 0;
            }
            const targetNode = getNode(resolvePath(target, ctx.cwd, ctx.user), true);
            if (!targetNode) {
                ctx.stderr(`ln: failed to access '${target}': No such file or directory\n`);
                return 1;
            }
            parent.children[name] = targetNode;
            saveState();
            return 0;
        },

        stat: (ctx) => {
            if (ctx.args.length === 0) {
                ctx.stderr('stat: missing operand\n');
                return 1;
            }
            let code = 0;
            for (const p of ctx.args) {
                const abs = resolvePath(p, ctx.cwd, ctx.user);
                const node = getNode(abs, false);
                if (!node) {
                    ctx.stderr(`stat: cannot stat '${p}': No such file or directory\n`);
                    code = 1;
                    continue;
                }
                const sz = node.type === 'file' ? node.content.length : 4096;
                const oct = (node.mode & 0o7777).toString(8).padStart(4, '0');
                const typeLabel = node.type === 'dir' ? 'directory' : node.type === 'symlink' ? 'symbolic link' : 'regular file';
                const uid = node.owner === 'root' ? 0 : 1000;
                const dt = new Date(node.mtime || Date.now()).toISOString().replace('T', ' ').slice(0, 19);
                ctx.stdout(`  File: ${p}${node.type === 'symlink' ? ` -> ${node.target}` : ''}\n`);
                ctx.stdout(`  Size: ${String(sz).padEnd(10)} Blocks: ${Math.ceil(sz / 512)}          IO Block: 4096   ${typeLabel}\n`);
                ctx.stdout(`Access: (${oct}/${formatMode(node)})  Uid: (${uid}/${node.owner})   Gid: (${uid}/${node.group})\n`);
                ctx.stdout(`Modify: ${dt}.000000000 +0300\n`);
            }
            return code;
        },

        file: (ctx) => {
            if (ctx.args.length === 0) {
                ctx.stderr('Usage: file [FILE]...\n');
                return 1;
            }
            for (const p of ctx.args) {
                const abs = resolvePath(p, ctx.cwd, ctx.user);
                const node = getNode(abs, false);
                if (!node) ctx.stdout(`${p}: cannot open \`${p}' (No such file or directory)\n`);
                else if (node.type === 'dir') ctx.stdout(`${p}: directory\n`);
                else if (node.type === 'symlink') ctx.stdout(`${p}: symbolic link to ${node.target}\n`);
                else if (node.content.startsWith('#!/')) {
                    const first = node.content.split('\n')[0];
                    ctx.stdout(`${p}: ${first.includes('python') ? 'Python script' : 'Bourne-Again shell script'}, ASCII text executable\n`);
                } else if (p.endsWith('.json')) ctx.stdout(`${p}: JSON data\n`);
                else if (p.endsWith('.js')) ctx.stdout(`${p}: JavaScript source, UTF-8 Unicode text\n`);
                else if (node.content.length === 0) ctx.stdout(`${p}: empty\n`);
                else ctx.stdout(`${p}: UTF-8 Unicode text\n`);
            }
            return 0;
        },

        find: (ctx) => {
            let startPath = '.';
            const args = [...ctx.args];
            if (args[0] && !args[0].startsWith('-')) startPath = args.shift();
            let namePat = null;
            let inamePat = null;
            let typeFilter = null;
            let maxDepth = Infinity;
            let emptyOnly = false;
            for (let i = 0; i < args.length; i++) {
                if (args[i] === '-name' && args[i + 1]) namePat = globToRegex(args[++i]);
                else if (args[i] === '-iname' && args[i + 1]) inamePat = new RegExp(globToRegex(args[++i]).source, 'i');
                else if (args[i] === '-type' && args[i + 1]) typeFilter = args[++i];
                else if (args[i] === '-maxdepth' && args[i + 1]) maxDepth = parseInt(args[++i], 10);
                else if (args[i] === '-empty') emptyOnly = true;
            }
            const startAbs = resolvePath(startPath, ctx.cwd, ctx.user);
            const startNode = getNode(startAbs, true);
            if (!startNode) {
                ctx.stderr(`find: '${startPath}': No such file or directory\n`);
                return 1;
            }
            const walk = (node, relPath, baseName, depth) => {
                const matchName = (!namePat || namePat.test(baseName)) && (!inamePat || inamePat.test(baseName));
                const matchType = !typeFilter || (typeFilter === 'd' && node.type === 'dir') || (typeFilter === 'f' && node.type === 'file') || (typeFilter === 'l' && node.type === 'symlink');
                const matchEmpty = !emptyOnly || (node.type === 'file' ? node.content.length === 0 : node.type === 'dir' && Object.keys(node.children).length === 0);
                if (matchName && matchType && matchEmpty) {
                    ctx.stdout(relPath + '\n');
                }
                if (node.type === 'dir' && depth < maxDepth) {
                    for (const [childName, childNode] of Object.entries(node.children)) {
                        const nextRel = relPath === '/' ? `/${childName}` : `${relPath}/${childName}`;
                        walk(childNode, nextRel, childName, depth + 1);
                    }
                }
            };
            const base = startPath.replace(/\/+$/, '') || '/';
            walk(startNode, base, base.split('/').pop() || '/', 0);
            return 0;
        },

        chmod: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const recursive = flags.has('R');
            if (positional.length < 2) {
                ctx.stderr('chmod: missing operand\n');
                return 1;
            }
            const modeSpec = positional[0];
            const applyMode = (node) => {
                if (/^[0-7]{3,4}$/.test(modeSpec)) {
                    node.mode = parseInt(modeSpec, 8);
                    return true;
                }
                const m = modeSpec.match(/^([ugoa]*)([+-=])([rwx]+)$/);
                if (!m) return false;
                const who = m[1] || 'a';
                const op = m[2];
                let bits = 0;
                if (m[3].includes('r')) bits |= 4;
                if (m[3].includes('w')) bits |= 2;
                if (m[3].includes('x')) bits |= 1;
                const shifts = [];
                if (who.includes('u') || who.includes('a')) shifts.push(6);
                if (who.includes('g') || who.includes('a')) shifts.push(3);
                if (who.includes('o') || who.includes('a')) shifts.push(0);
                for (const s of shifts) {
                    if (op === '+') node.mode |= (bits << s);
                    else if (op === '-') node.mode &= ~(bits << s);
                    else if (op === '=') node.mode = (node.mode & ~(7 << s)) | (bits << s);
                }
                return true;
            };
            const walk = (node) => {
                if (!applyMode(node)) return false;
                if (recursive && node.type === 'dir') {
                    for (const c of Object.values(node.children)) walk(c);
                }
                return true;
            };
            for (const t of positional.slice(1)) {
                const abs = resolvePath(t, ctx.cwd, ctx.user);
                const node = getNode(abs, true);
                if (!node) { ctx.stderr(`chmod: cannot access '${t}': No such file or directory\n`); return 1; }
                if (ctx.user !== 'root' && node.owner !== ctx.user) {
                    ctx.stderr(`chmod: changing permissions of '${t}': Operation not permitted\n`);
                    return 1;
                }
                if (!walk(node)) { ctx.stderr(`chmod: invalid mode: '${modeSpec}'\n`); return 1; }
            }
            saveState();
            return 0;
        },

        chown: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const recursive = flags.has('R');
            if (positional.length < 2) {
                ctx.stderr('chown: missing operand\n');
                return 1;
            }
            if (ctx.user !== 'root') {
                ctx.stderr('chown: changing ownership: Operation not permitted\n');
                return 1;
            }
            const [ownerSpec, ...targets] = positional;
            const [newOwner, newGroup] = ownerSpec.split(':');
            const applyOwner = (node) => {
                if (newOwner) node.owner = newOwner;
                if (newGroup) node.group = newGroup;
                if (recursive && node.type === 'dir') {
                    for (const c of Object.values(node.children)) applyOwner(c);
                }
            };
            for (const t of targets) {
                const node = getNode(resolvePath(t, ctx.cwd, ctx.user), true);
                if (!node) { ctx.stderr(`chown: cannot access '${t}': No such file or directory\n`); return 1; }
                applyOwner(node);
            }
            saveState();
            return 0;
        },

        du: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const human = flags.has('h');
            const summary = flags.has('s');
            const targets = positional.length ? positional : ['.'];
            const calc = (node, label) => {
                if (node.type === 'file') {
                    const bytes = Math.max(4096, node.content.length);
                    if (!summary) ctx.stdout(`${(human ? formatSizeHuman(bytes) : String(Math.ceil(bytes / 1024))).padEnd(8)}${label}\n`);
                    return bytes;
                }
                if (node.type !== 'dir') return 0;
                let total = 4096;
                for (const [k, c] of Object.entries(node.children)) {
                    total += calc(c, label === '/' ? `/${k}` : `${label}/${k}`);
                }
                ctx.stdout(`${(human ? formatSizeHuman(total) : String(Math.ceil(total / 1024))).padEnd(8)}${label}\n`);
                return total;
            };
            for (const t of targets) {
                const node = getNode(resolvePath(t, ctx.cwd, ctx.user), true);
                if (!node) { ctx.stderr(`du: cannot access '${t}': No such file or directory\n`); return 1; }
                calc(node, t);
            }
            return 0;
        },

        df: (ctx) => {
            const { flags } = parseFlags(ctx.args);
            const h = flags.has('h');
            const T = flags.has('T');
            if (T) {
                ctx.stdout(
                    'Filesystem     Type      1K-blocks      Used Available Use% Mounted on\n' +
                    (h
                        ? '/dev/nvme0n1p2 ext4            64G      6.2G       55G  11% /\n' +
                          'tmpfs          tmpfs          3.9G      1.2M      3.9G   1% /tmp\n' +
                          'udev           devtmpfs       3.9G         0      3.9G   0% /dev\n'
                        : '/dev/nvme0n1p2 ext4       65536000   6501171  57671680  11% /\n' +
                          'tmpfs          tmpfs       4071424      1228   4070196   1% /tmp\n' +
                          'udev           devtmpfs    4021424         0   4021424   0% /dev\n')
                );
            } else {
                ctx.stdout(
                    h
                        ? 'Filesystem      Size  Used Avail Use% Mounted on\n' +
                          '/dev/nvme0n1p2   64G  6.2G   55G  11% /\n' +
                          'tmpfs           3.9G  1.2M  3.9G   1% /tmp\n' +
                          'udev            3.9G     0  3.9G   0% /dev\n'
                        : 'Filesystem     1K-blocks    Used Available Use% Mounted on\n' +
                          '/dev/nvme0n1p2  65536000 6501171  57671680  11% /\n' +
                          'tmpfs            4071424    1228   4070196   1% /tmp\n' +
                          'udev             4021424       0   4021424   0% /dev\n'
                );
            }
            return 0;
        },

        basename: (ctx) => {
            if (!ctx.args[0]) { ctx.stderr('basename: missing operand\n'); return 1; }
            let base = ctx.args[0].replace(/\/+$/, '').split('/').pop() || '/';
            if (ctx.args[1] && base.endsWith(ctx.args[1]) && base !== ctx.args[1]) {
                base = base.slice(0, -ctx.args[1].length);
            }
            ctx.stdout(base + '\n');
            return 0;
        },

        dirname: (ctx) => {
            if (!ctx.args[0]) { ctx.stderr('dirname: missing operand\n'); return 1; }
            const clean = ctx.args[0].replace(/\/+$/, '');
            const idx = clean.lastIndexOf('/');
            ctx.stdout((idx === -1 ? '.' : idx === 0 ? '/' : clean.slice(0, idx)) + '\n');
            return 0;
        },

        realpath: (ctx) => {
            if (!ctx.args[0]) { ctx.stderr('realpath: missing operand\n'); return 1; }
            ctx.stdout(resolvePath(ctx.args[0], ctx.cwd, ctx.user) + '\n');
            return 0;
        },

        readlink: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            if (!positional[0]) { ctx.stderr('readlink: missing operand\n'); return 1; }
            const abs = resolvePath(positional[0], ctx.cwd, ctx.user);
            if (flags.has('f')) {
                ctx.stdout(abs + '\n');
                return 0;
            }
            const node = getNode(abs, false);
            if (!node || node.type !== 'symlink') return 1;
            ctx.stdout(node.target + '\n');
            return 0;
        },

        // ---- TEXT & STREAM PROCESSING ----
        echo: (ctx) => {
            let noNewline = false;
            let interpretEsc = false;
            let i = 0;
            while (i < ctx.args.length && /^-[neE]+$/.test(ctx.args[i])) {
                if (ctx.args[i].includes('n')) noNewline = true;
                if (ctx.args[i].includes('e')) interpretEsc = true;
                if (ctx.args[i].includes('E')) interpretEsc = false;
                i++;
            }
            let text = ctx.args.slice(i).join(' ');
            if (interpretEsc) {
                text = text
                    .replace(/\\n/g, '\n')
                    .replace(/\\t/g, '\t')
                    .replace(/\\r/g, '\r')
                    .replace(/\\e/g, '\x1b')
                    .replace(/\\033/g, '\x1b')
                    .replace(/\\x1b/gi, '\x1b')
                    .replace(/\\\\/g, '\\');
            }
            ctx.stdout(text + (noNewline ? '' : '\n'));
            return 0;
        },

        printf: (ctx) => {
            if (!ctx.args[0]) return 0;
            let fmt = ctx.args[0]
                .replace(/\\n/g, '\n')
                .replace(/\\t/g, '\t')
                .replace(/\\e|\\033/g, '\x1b')
                .replace(/\\\\/g, '\\');
            let argIdx = 1;
            const out = fmt.replace(/%(-?\d+)?(?:\.(\d+))?([sdxf])/g, (_, width, prec, spec) => {
                const raw = ctx.args[argIdx++] ?? '';
                let val = raw;
                if (spec === 'd') val = String(parseInt(raw, 10) || 0);
                else if (spec === 'x') val = (parseInt(raw, 10) || 0).toString(16);
                else if (spec === 'f') val = (parseFloat(raw) || 0).toFixed(prec ? parseInt(prec, 10) : 6);
                if (width) {
                    const w = parseInt(width, 10);
                    val = w < 0 ? val.padEnd(-w) : val.padStart(w);
                }
                return val;
            });
            ctx.stdout(out);
            return 0;
        },

        cat: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const showNum = flags.has('n');
            const showNonBlank = flags.has('b');
            const showEnds = flags.has('E');
            const { contents, errors } = readInputsFromArgsOrStdin(positional, ctx, 'cat');
            for (const err of errors) ctx.stderr(err + '\n');

            let lineNo = 1;
            for (const item of contents) {
                let text = item.text;
                if (showNum || showNonBlank || showEnds) {
                    const lines = text.split('\n');
                    const hasTrailing = text.endsWith('\n');
                    if (hasTrailing) lines.pop();
                    const formatted = lines.map(l => {
                        const end = showEnds ? '$' : '';
                        if (showNonBlank) {
                            return l.length > 0 ? `${String(lineNo++).padStart(6)}  ${l}${end}` : l + end;
                        }
                        if (showNum) {
                            return `${String(lineNo++).padStart(6)}  ${l}${end}`;
                        }
                        return l + end;
                    });
                    ctx.stdout(formatted.join('\n') + (hasTrailing ? '\n' : ''));
                } else {
                    ctx.stdout(text);
                }
            }
            return errors.length > 0 ? 1 : 0;
        },

        tac: (ctx) => {
            const { contents, errors } = readInputsFromArgsOrStdin(ctx.args, ctx, 'tac');
            for (const err of errors) ctx.stderr(err + '\n');
            for (const item of contents) {
                const lines = item.text.replace(/\n$/, '').split('\n');
                ctx.stdout(lines.reverse().join('\n') + (item.text ? '\n' : ''));
            }
            return errors.length > 0 ? 1 : 0;
        },

        head: (ctx) => {
            const { opts, positional } = parseFlags(ctx.args, new Set(['n', 'c']));
            const numArg = ctx.args.find(a => /^-\d+$/.test(a));
            const count = opts.n ? parseInt(opts.n, 10) : numArg ? parseInt(numArg.slice(1), 10) : 10;
            const filteredPos = positional.filter(a => !/^-\d+$/.test(a));
            const { contents, errors } = readInputsFromArgsOrStdin(filteredPos, ctx, 'head');
            for (const err of errors) ctx.stderr(err + '\n');
            for (const item of contents) {
                if (opts.c) {
                    ctx.stdout(item.text.slice(0, parseInt(opts.c, 10)));
                } else {
                    const lines = item.text.split('\n');
                    const sliced = lines.slice(0, count);
                    ctx.stdout(sliced.join('\n') + (sliced.length ? '\n' : ''));
                }
            }
            return errors.length > 0 ? 1 : 0;
        },

        tail: (ctx) => {
            const { opts, positional } = parseFlags(ctx.args, new Set(['n', 'c']));
            const numArg = ctx.args.find(a => /^-\d+$/.test(a));
            const count = opts.n ? parseInt(opts.n, 10) : numArg ? parseInt(numArg.slice(1), 10) : 10;
            const filteredPos = positional.filter(a => !/^-\d+$/.test(a));
            const { contents, errors } = readInputsFromArgsOrStdin(filteredPos, ctx, 'tail');
            for (const err of errors) ctx.stderr(err + '\n');
            for (const item of contents) {
                if (opts.c) {
                    ctx.stdout(item.text.slice(-parseInt(opts.c, 10)));
                } else {
                    const clean = item.text.endsWith('\n') ? item.text.slice(0, -1) : item.text;
                    if (!clean) continue;
                    const lines = clean.split('\n');
                    ctx.stdout(lines.slice(-count).join('\n') + '\n');
                }
            }
            return errors.length > 0 ? 1 : 0;
        },

        grep: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const ignoreCase = flags.has('i');
            const invert = flags.has('v');
            const showLineNum = flags.has('n');
            const countOnly = flags.has('c');
            const filesOnly = flags.has('l');
            const recursive = flags.has('r') || flags.has('R');
            const colorMode = !ctx.isPiped && !flags.has('color=never');

            if (positional.length === 0) {
                ctx.stderr('Usage: grep [OPTION]... PATTERNS [FILE]...\n');
                return 2;
            }
            const pattern = positional[0];
            const files = positional.slice(1);
            let re;
            try {
                re = new RegExp(pattern, ignoreCase ? 'i' : '');
            } catch (_) {
                re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), ignoreCase ? 'i' : '');
            }

            let inputs = [];
            let code = 0;

            const collectDir = (dirAbs, displayPath) => {
                const node = getNode(dirAbs, true);
                if (!node) return;
                if (node.type === 'file') {
                    inputs.push({ name: displayPath, text: node.content });
                } else if (node.type === 'dir') {
                    for (const [k, c] of Object.entries(node.children)) {
                        const subAbs = dirAbs === '/' ? `/${k}` : `${dirAbs}/${k}`;
                        const subDisp = displayPath === '.' ? `./${k}` : `${displayPath}/${k}`;
                        if (c.type === 'file') inputs.push({ name: subDisp, text: c.content });
                        else if (c.type === 'dir' && recursive) collectDir(subAbs, subDisp);
                    }
                }
            };

            if (files.length === 0) {
                inputs.push({ name: '', text: ctx.stdin || '' });
            } else {
                for (const f of files) {
                    const abs = resolvePath(f, ctx.cwd, ctx.user);
                    const node = getNode(abs, true);
                    if (!node) {
                        ctx.stderr(`grep: ${f}: No such file or directory\n`);
                        code = 2;
                    } else if (node.type === 'dir' && !recursive) {
                        ctx.stderr(`grep: ${f}: Is a directory\n`);
                        code = 2;
                    } else {
                        collectDir(abs, f);
                    }
                }
            }

            let totalMatches = 0;
            const multiFile = inputs.length > 1;
            const globalRe = new RegExp(re.source, (ignoreCase ? 'i' : '') + 'g');

            for (const item of inputs) {
                const lines = item.text.replace(/\n$/, '').split('\n');
                if (item.text === '') continue;
                let fileMatches = 0;
                for (let idx = 0; idx < lines.length; idx++) {
                    const line = lines[idx];
                    const matched = re.test(line);
                    if (matched !== invert) {
                        fileMatches++;
                        totalMatches++;
                        if (filesOnly) {
                            ctx.stdout(item.name + '\n');
                            break;
                        }
                        if (!countOnly) {
                            const prefix = (multiFile && item.name ? `${ANSI.MAGENTA}${item.name}${ANSI.RESET}:` : '') +
                                           (showLineNum ? `${ANSI.GREEN}${idx + 1}${ANSI.RESET}:` : '');
                            const highlighted = (!invert && colorMode)
                                ? line.replace(globalRe, m => `${ANSI.BOLD}${ANSI.BRIGHT_RED}${m}${ANSI.RESET}`)
                                : line;
                            ctx.stdout(prefix + highlighted + '\n');
                        }
                    }
                }
                if (countOnly) {
                    ctx.stdout((multiFile && item.name ? `${item.name}:` : '') + `${fileMatches}\n`);
                }
            }
            if (code === 2) return 2;
            return totalMatches > 0 ? 0 : 1;
        },

        wc: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const showL = flags.has('l');
            const showW = flags.has('w');
            const showC = flags.has('c') || flags.has('m');
            const showAll = !showL && !showW && !showC;
            const { contents, errors } = readInputsFromArgsOrStdin(positional, ctx, 'wc');
            for (const err of errors) ctx.stderr(err + '\n');

            let totL = 0, totW = 0, totC = 0;
            for (const item of contents) {
                const l = (item.text.match(/\n/g) || []).length;
                const trimmed = item.text.trim();
                const w = trimmed ? trimmed.split(/\s+/).length : 0;
                const c = item.text.length;
                totL += l; totW += w; totC += c;
                const parts = [];
                if (showAll || showL) parts.push(String(l).padStart(7));
                if (showAll || showW) parts.push(String(w).padStart(7));
                if (showAll || showC) parts.push(String(c).padStart(7));
                ctx.stdout(parts.join(' ') + (item.name !== '-' ? ` ${item.name}` : '') + '\n');
            }
            if (contents.length > 1) {
                const parts = [];
                if (showAll || showL) parts.push(String(totL).padStart(7));
                if (showAll || showW) parts.push(String(totW).padStart(7));
                if (showAll || showC) parts.push(String(totC).padStart(7));
                ctx.stdout(parts.join(' ') + ' total\n');
            }
            return errors.length > 0 ? 1 : 0;
        },

        sort: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const rev = flags.has('r');
            const num = flags.has('n');
            const uniq = flags.has('u');
            const fold = flags.has('f');
            const { contents, errors } = readInputsFromArgsOrStdin(positional, ctx, 'sort');
            for (const err of errors) ctx.stderr(err + '\n');
            let lines = contents.flatMap(c => c.text.replace(/\n$/, '').split('\n')).filter((l, idx, arr) => !(arr.length === 1 && l === ''));
            lines.sort((a, b) => {
                if (num) return (parseFloat(a) || 0) - (parseFloat(b) || 0);
                const aa = fold ? a.toLowerCase() : a;
                const bb = fold ? b.toLowerCase() : b;
                return aa.localeCompare(bb);
            });
            if (rev) lines.reverse();
            if (uniq) lines = [...new Set(lines)];
            if (lines.length > 0) ctx.stdout(lines.join('\n') + '\n');
            return errors.length > 0 ? 1 : 0;
        },

        uniq: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const count = flags.has('c');
            const dupOnly = flags.has('d');
            const uniqOnly = flags.has('u');
            const ignoreCase = flags.has('i');
            const { contents, errors } = readInputsFromArgsOrStdin(positional, ctx, 'uniq');
            for (const err of errors) ctx.stderr(err + '\n');
            const lines = contents.flatMap(c => c.text.replace(/\n$/, '').split('\n')).filter((l, idx, arr) => !(arr.length === 1 && l === ''));
            const groups = [];
            for (const line of lines) {
                const key = ignoreCase ? line.toLowerCase() : line;
                if (groups.length > 0 && groups[groups.length - 1].key === key) {
                    groups[groups.length - 1].count++;
                } else {
                    groups.push({ key, line, count: 1 });
                }
            }
            for (const g of groups) {
                if (dupOnly && g.count < 2) continue;
                if (uniqOnly && g.count > 1) continue;
                ctx.stdout((count ? `${String(g.count).padStart(7)} ` : '') + g.line + '\n');
            }
            return errors.length > 0 ? 1 : 0;
        },

        cut: (ctx) => {
            const { opts, positional } = parseFlags(ctx.args, new Set(['d', 'f', 'c']));
            const delim = opts.d !== undefined ? opts.d : '\t';
            const { contents, errors } = readInputsFromArgsOrStdin(positional, ctx, 'cut');
            for (const err of errors) ctx.stderr(err + '\n');

            const parseRange = (spec) => {
                const indices = [];
                for (const part of spec.split(',')) {
                    if (part.includes('-')) {
                        const [a, b] = part.split('-').map(n => n ? parseInt(n, 10) : null);
                        indices.push({ start: a || 1, end: b || Infinity });
                    } else {
                        const n = parseInt(part, 10);
                        indices.push({ start: n, end: n });
                    }
                }
                return indices;
            };
            const fieldRanges = opts.f ? parseRange(opts.f) : null;
            const charRanges = opts.c ? parseRange(opts.c) : null;

            for (const item of contents) {
                const lines = item.text.replace(/\n$/, '').split('\n');
                for (const line of lines) {
                    if (charRanges) {
                        let out = '';
                        for (let i = 0; i < line.length; i++) {
                            if (charRanges.some(r => (i + 1) >= r.start && (i + 1) <= r.end)) out += line[i];
                        }
                        ctx.stdout(out + '\n');
                    } else if (fieldRanges) {
                        if (!line.includes(delim)) { ctx.stdout(line + '\n'); continue; }
                        const parts = line.split(delim);
                        const kept = parts.filter((_, idx) => fieldRanges.some(r => (idx + 1) >= r.start && (idx + 1) <= r.end));
                        ctx.stdout(kept.join(delim) + '\n');
                    }
                }
            }
            return 0;
        },

        tr: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const expandSet = (s) => {
                let res = s
                    .replace(/\[:lower:\]/g, 'a-z')
                    .replace(/\[:upper:\]/g, 'A-Z')
                    .replace(/\[:digit:\]/g, '0-9')
                    .replace(/\[:space:\]/g, ' \t\n\r');
                let chars = '';
                for (let i = 0; i < res.length; i++) {
                    if (i + 2 < res.length && res[i + 1] === '-') {
                        const start = res.charCodeAt(i);
                        const end = res.charCodeAt(i + 2);
                        for (let c = start; c <= end; c++) chars += String.fromCharCode(c);
                        i += 2;
                    } else {
                        chars += res[i];
                    }
                }
                return chars;
            };
            const set1 = expandSet(positional[0] || '');
            const set2 = expandSet(positional[1] || '');
            const input = ctx.stdin || '';
            let out = '';
            if (flags.has('d')) {
                for (const ch of input) if (!set1.includes(ch)) out += ch;
            } else {
                for (const ch of input) {
                    const idx = set1.indexOf(ch);
                    out += idx !== -1 && set2.length > 0 ? set2[Math.min(idx, set2.length - 1)] : ch;
                }
            }
            if (flags.has('s') && (set2 || set1)) {
                const squeezeSet = set2 || set1;
                let sq = '';
                let prev = '';
                for (const ch of out) {
                    if (ch === prev && squeezeSet.includes(ch)) continue;
                    sq += ch;
                    prev = ch;
                }
                out = sq;
            }
            ctx.stdout(out);
            return 0;
        },

        sed: (ctx) => {
            const { flags, opts, positional } = parseFlags(ctx.args, new Set(['e']));
            const inPlace = flags.has('i');
            const script = opts.e || positional[0];
            const files = opts.e ? positional : positional.slice(1);
            if (!script) {
                ctx.stderr('sed: missing expression\n');
                return 1;
            }

            const transformText = (text) => {
                const lines = text.replace(/\n$/, '').split('\n');
                const subMatch = script.match(/^s(.)(.*?)\1(.*?)\1([gi]*)$/);
                const delMatch = script.match(/^(\d+)d$/);
                const outLines = [];
                for (let idx = 0; idx < lines.length; idx++) {
                    let line = lines[idx];
                    if (delMatch) {
                        if (idx + 1 === parseInt(delMatch[1], 10)) continue;
                    } else if (subMatch) {
                        const [, , pat, rep, mods] = subMatch;
                        const re = new RegExp(pat, mods);
                        line = line.replace(re, rep);
                    }
                    outLines.push(line);
                }
                return outLines.join('\n') + (text.endsWith('\n') || outLines.length > 0 ? '\n' : '');
            };

            if (files.length === 0) {
                ctx.stdout(transformText(ctx.stdin || ''));
                return 0;
            }
            for (const f of files) {
                const abs = resolvePath(f, ctx.cwd, ctx.user);
                const node = getNode(abs, true);
                if (!node || node.type !== 'file') {
                    ctx.stderr(`sed: can't read ${f}: No such file or directory\n`);
                    return 2;
                }
                const resText = transformText(node.content);
                if (inPlace) writeFile(abs, resText, ctx.user, false);
                else ctx.stdout(resText);
            }
            return 0;
        },

        awk: (ctx) => {
            const { opts, positional } = parseFlags(ctx.args, new Set(['F']));
            const sep = opts.F || /\s+/;
            const prog = positional[0];
            const files = positional.slice(1);
            if (!prog) { ctx.stderr('awk: missing program\n'); return 1; }

            const { contents, errors } = readInputsFromArgsOrStdin(files, ctx, 'awk');
            for (const err of errors) ctx.stderr(err + '\n');

            // Supports optional /pattern/ { print $1, $2, NR, NF, $0 }
            let patRe = null;
            let body = prog.trim();
            const patMatch = body.match(/^\/(.+?)\/\s*(\{.*\})$/);
            if (patMatch) {
                patRe = new RegExp(patMatch[1]);
                body = patMatch[2];
            }
            const printMatch = body.match(/^\{\s*print\s*(.*?)\s*;?\s*\}$/);

            for (const item of contents) {
                const lines = item.text.replace(/\n$/, '').split('\n');
                for (let nr = 0; nr < lines.length; nr++) {
                    const line = lines[nr];
                    if (item.text === '' && lines.length === 1) continue;
                    if (patRe && !patRe.test(line)) continue;
                    const fields = opts.F ? line.split(sep) : line.trim().split(/\s+/);
                    if (!printMatch || !printMatch[1]) {
                        ctx.stdout(line + '\n');
                    } else {
                        const exprs = printMatch[1].split(',').map(s => s.trim());
                        const vals = exprs.map(ex => {
                            if (ex === '$0') return line;
                            if (ex === 'NR') return String(nr + 1);
                            if (ex === 'NF') return String(fields.length);
                            if (/^\$\d+$/.test(ex)) {
                                const idx = parseInt(ex.slice(1), 10);
                                return idx === 0 ? line : (fields[idx - 1] ?? '');
                            }
                            if ((ex.startsWith('"') && ex.endsWith('"'))) return ex.slice(1, -1);
                            return ex;
                        });
                        ctx.stdout(vals.join(' ') + '\n');
                    }
                }
            }
            return 0;
        },

        diff: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            if (positional.length < 2) {
                ctx.stderr('diff: missing operand\n');
                return 2;
            }
            const [f1, f2] = positional;
            const n1 = getNode(resolvePath(f1, ctx.cwd, ctx.user), true);
            const n2 = getNode(resolvePath(f2, ctx.cwd, ctx.user), true);
            if (!n1 || n1.type !== 'file') { ctx.stderr(`diff: ${f1}: No such file\n`); return 2; }
            if (!n2 || n2.type !== 'file') { ctx.stderr(`diff: ${f2}: No such file\n`); return 2; }
            if (n1.content === n2.content) return 0;

            const a = n1.content.replace(/\n$/, '').split('\n');
            const b = n2.content.replace(/\n$/, '').split('\n');
            if (flags.has('u')) {
                ctx.stdout(`${ANSI.BOLD}--- ${f1}\n+++ ${f2}\n${ANSI.RESET}${ANSI.CYAN}@@ -1,${a.length} +1,${b.length} @@${ANSI.RESET}\n`);
                const max = Math.max(a.length, b.length);
                for (let i = 0; i < max; i++) {
                    if (a[i] === b[i]) ctx.stdout(` ${a[i]}\n`);
                    else {
                        if (a[i] !== undefined) ctx.stdout(`${ANSI.RED}-${a[i]}${ANSI.RESET}\n`);
                        if (b[i] !== undefined) ctx.stdout(`${ANSI.GREEN}+${b[i]}${ANSI.RESET}\n`);
                    }
                }
            } else {
                const max = Math.max(a.length, b.length);
                for (let i = 0; i < max; i++) {
                    if (a[i] !== b[i]) {
                        ctx.stdout(`${i + 1}c${i + 1}\n`);
                        if (a[i] !== undefined) ctx.stdout(`${ANSI.RED}< ${a[i]}${ANSI.RESET}\n`);
                        ctx.stdout('---\n');
                        if (b[i] !== undefined) ctx.stdout(`${ANSI.GREEN}> ${b[i]}${ANSI.RESET}\n`);
                    }
                }
            }
            return 1;
        },

        tee: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const append = flags.has('a');
            const data = ctx.stdin || '';
            for (const f of positional) {
                writeFile(resolvePath(f, ctx.cwd, ctx.user), data, ctx.user, append);
            }
            ctx.stdout(data);
            return 0;
        },

        xargs: async (ctx) => {
            const tokens = (ctx.stdin || '').trim().split(/\s+/).filter(Boolean);
            if (tokens.length === 0) return 0;
            const targetCmd = ctx.args.length ? ctx.args : ['echo'];
            const fullCmd = [...targetCmd, ...tokens].map(t => JSON.stringify(t)).join(' ');
            const res = await runCommandLine(fullCmd, { captureOnly: true });
            ctx.stdout(res.stdout);
            ctx.stderr(res.stderr);
            return res.exitCode;
        },

        rev: (ctx) => {
            const { contents } = readInputsFromArgsOrStdin(ctx.args, ctx, 'rev');
            for (const item of contents) {
                const lines = item.text.replace(/\n$/, '').split('\n');
                ctx.stdout(lines.map(l => [...l].reverse().join('')).join('\n') + '\n');
            }
            return 0;
        },

        nl: (ctx) => {
            const { contents } = readInputsFromArgsOrStdin(ctx.args, ctx, 'nl');
            let n = 1;
            for (const item of contents) {
                const lines = item.text.replace(/\n$/, '').split('\n');
                for (const l of lines) {
                    ctx.stdout(l.trim() ? `${String(n++).padStart(6)}\t${l}\n` : '\n');
                }
            }
            return 0;
        },

        base64: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const { contents, errors } = readInputsFromArgsOrStdin(positional, ctx, 'base64');
            for (const e of errors) ctx.stderr(e + '\n');
            for (const item of contents) {
                try {
                    if (flags.has('d') || flags.has('decode')) {
                        const bin = atob(item.text.replace(/\s+/g, ''));
                        const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
                        ctx.stdout(new TextDecoder().decode(bytes));
                    } else {
                        const bytes = new TextEncoder().encode(item.text);
                        let bin = '';
                        bytes.forEach(b => { bin += String.fromCharCode(b); });
                        ctx.stdout(btoa(bin) + '\n');
                    }
                } catch (_) {
                    ctx.stderr('base64: invalid input\n');
                    return 1;
                }
            }
            return 0;
        },

        md5sum: (ctx) => {
            const { contents, errors } = readInputsFromArgsOrStdin(ctx.args, ctx, 'md5sum');
            for (const e of errors) ctx.stderr(e + '\n');
            for (const item of contents) {
                ctx.stdout(`${md5Hex(item.text)}  ${item.name}\n`);
            }
            return errors.length > 0 ? 1 : 0;
        },

        sha256sum: (ctx) => {
            const { contents, errors } = readInputsFromArgsOrStdin(ctx.args, ctx, 'sha256sum');
            for (const e of errors) ctx.stderr(e + '\n');
            for (const item of contents) {
                ctx.stdout(`${sha256Hex(item.text)}  ${item.name}\n`);
            }
            return errors.length > 0 ? 1 : 0;
        },

        jq: (ctx) => {
            const query = ctx.args[0] || '.';
            const files = ctx.args.slice(1);
            const { contents, errors } = readInputsFromArgsOrStdin(files, ctx, 'jq');
            for (const e of errors) ctx.stderr(e + '\n');
            for (const item of contents) {
                let data;
                try {
                    data = JSON.parse(item.text);
                } catch (err) {
                    ctx.stderr(`jq: parse error: ${err.message}\n`);
                    return 4;
                }
                const evalJq = (obj, q) => {
                    q = q.trim();
                    if (q === '.') return [obj];
                    if (q === 'keys') return [Object.keys(obj)];
                    if (q === 'length') return [Array.isArray(obj) || typeof obj === 'string' ? obj.length : Object.keys(obj).length];
                    if (q === '.[]') return Array.isArray(obj) ? obj : Object.values(obj);
                    const parts = q.replace(/^\./, '').split('.');
                    let cur = [obj];
                    for (const p of parts) {
                        if (!p) continue;
                        const arrMatch = p.match(/^([^\[]*)\[(\d*)\]$/);
                        if (arrMatch) {
                            const [, key, idx] = arrMatch;
                            cur = cur.flatMap(v => {
                                const target = key ? (v && v[key]) : v;
                                if (!Array.isArray(target)) return [null];
                                return idx === '' ? target : [target[parseInt(idx, 10)] ?? null];
                            });
                        } else {
                            cur = cur.map(v => (v && typeof v === 'object') ? (v[p] ?? null) : null);
                        }
                    }
                    return cur;
                };
                const results = evalJq(data, query);
                for (const r of results) {
                    ctx.stdout(JSON.stringify(r, null, 2) + '\n');
                }
            }
            return 0;
        },

        yes: (ctx) => {
            const msg = ctx.args.length ? ctx.args.join(' ') : 'y';
            ctx.stdout((msg + '\n').repeat(30));
            return 0;
        },

        true: () => 0,
        false: () => 1,

        // ---- UBUNTU PACKAGE MANAGEMENT (APT / APT-GET / DPKG) ----
        apt: async (ctx) => COMMANDS['apt-get'](ctx),

        'apt-get': async (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const assumeYes = flags.has('y') || flags.has('yes');
            const action = positional[0];
            const pkgNames = positional.slice(1);

            if (!action) {
                ctx.stdout('apt 2.8.3 (amd64)\nUsage: apt [options] command\n\nMost used commands:\n  list - list packages based on package names\n  search - search in package descriptions\n  show - show package details\n  install - install packages\n  remove - remove packages\n  update - update list of available packages\n  upgrade - upgrade the system by installing/upgrading packages\n');
                return 0;
            }

            if (action === 'search') {
                const q = (pkgNames[0] || '').toLowerCase();
                ctx.stdout('Sorting... Done\nFull Text Search... Done\n');
                for (const [name, info] of Object.entries(state.packages)) {
                    if (name.includes(q) || info.desc.toLowerCase().includes(q)) {
                        const mark = info.installed ? ' [installed]' : '';
                        ctx.stdout(`${ANSI.GREEN}${name}${ANSI.RESET}/noble ${info.version} amd64${mark}\n  ${info.desc}\n\n`);
                    }
                }
                return 0;
            }

            if (action === 'show') {
                const name = pkgNames[0];
                const info = state.packages[name];
                if (!info) {
                    ctx.stderr(`N: Unable to locate package ${name}\nE: No packages found\n`);
                    return 100;
                }
                ctx.stdout(`Package: ${name}\nVersion: ${info.version}\nPriority: optional\nSection: ${info.section}\nMaintainer: Ubuntu Developers <ubuntu-devel-discuss@lists.ubuntu.com>\nInstalled-Size: ${info.size} kB\nAPT-Manual-Installed: ${info.installed ? 'yes' : 'no'}\nDescription: ${info.desc}\n`);
                return 0;
            }

            if (action === 'list') {
                ctx.stdout('Listing... Done\n');
                const onlyInstalled = flags.has('installed');
                for (const [name, info] of Object.entries(state.packages)) {
                    if (onlyInstalled && !info.installed) continue;
                    if (flags.has('upgradable')) continue;
                    ctx.stdout(`${ANSI.GREEN}${name}${ANSI.RESET}/noble,now ${info.version} amd64 ${info.installed ? '[installed]' : ''}\n`);
                }
                return 0;
            }

            if (ctx.user !== 'root') {
                ctx.stderr('E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?\n');
                return 100;
            }

            const streamLine = async (line, delay = 55) => {
                if (!ctx.isPiped && ctx.isTTY) {
                    printANSI(line);
                    await sleepMs(delay, ctx.signal);
                } else {
                    ctx.stdout(line + '\n');
                }
            };

            if (action === 'update') {
                const lines = [
                    'Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease',
                    'Get:2 http://archive.ubuntu.com/ubuntu noble-updates InRelease [126 kB]',
                    'Get:3 http://archive.ubuntu.com/ubuntu noble-backports InRelease [126 kB]',
                    'Get:4 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]',
                    'Get:5 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 Packages [1,912 kB]',
                    'Fetched 2,290 kB in 1s (2,140 kB/s)',
                    'Reading package lists... Done',
                    'Building dependency tree... Done',
                    'Reading state information... Done',
                    'All packages are up to date.'
                ];
                for (const l of lines) {
                    if (ctx.signal && ctx.signal.aborted) return 130;
                    await streamLine(l, 70);
                }
                return 0;
            }

            if (action === 'upgrade' || action === 'dist-upgrade' || action === 'autoremove') {
                await streamLine('Reading package lists... Done', 60);
                await streamLine('Building dependency tree... Done', 60);
                await streamLine('Calculating upgrade... Done', 60);
                await streamLine('0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.', 30);
                return 0;
            }

            if (action === 'install') {
                if (pkgNames.length === 0) {
                    ctx.stderr('E: No packages specified\n');
                    return 100;
                }
                const toInstall = [];
                for (const p of pkgNames) {
                    if (!state.packages[p]) {
                        ctx.stderr(`Reading package lists... Done\nBuilding dependency tree... Done\nE: Unable to locate package ${p}\n`);
                        return 100;
                    }
                    if (!state.packages[p].installed) toInstall.push(p);
                }
                if (toInstall.length === 0) {
                    ctx.stdout(`${pkgNames[0]} is already the newest version (${state.packages[pkgNames[0]].version}).\n0 upgraded, 0 newly installed, 0 to remove.\n`);
                    return 0;
                }
                const totalKb = toInstall.reduce((s, p) => s + state.packages[p].size, 0);
                await streamLine('Reading package lists... Done', 50);
                await streamLine('Building dependency tree... Done', 50);
                await streamLine(`The following NEW packages will be installed:\n  ${toInstall.join(' ')}`, 40);
                await streamLine(`0 upgraded, ${toInstall.length} newly installed, 0 to remove.\nNeed to get ${totalKb} kB of archives.`, 40);

                if (!assumeYes && ctx.isTTY && !ctx.isPiped) {
                    const ans = await promptUser('Do you want to continue? [Y/n] ');
                    if (ans.trim() && !/^y(es)?$/i.test(ans.trim())) {
                        ctx.stdout('Abort.\n');
                        return 1;
                    }
                }

                for (let i = 0; i < toInstall.length; i++) {
                    const p = toInstall[i];
                    const info = state.packages[p];
                    await streamLine(`Get:${i + 1} http://archive.ubuntu.com/ubuntu noble/universe amd64 ${p} amd64 ${info.version} [${info.size} kB]`, 90);
                    await streamLine(`Unpacking ${p} (${info.version}) ...`, 90);
                    await streamLine(`Setting up ${p} (${info.version}) ...`, 90);
                    info.installed = true;
                    for (const b of info.bins) {
                        const usrBin = getNode('/usr/bin', true);
                        if (usrBin && usrBin.type === 'dir') {
                            usrBin.children[b] = mkFile(`#!/bin/sh\n# ELF 64-bit binary (${b})\n`, 0o755, 'root', 'root');
                        }
                    }
                    appendLog('/var/log/dpkg.log', `${new Date().toISOString().slice(0, 19).replace('T', ' ')} status installed ${p}:amd64 ${info.version}`);
                }
                saveState();
                return 0;
            }

            if (action === 'remove' || action === 'purge') {
                if (pkgNames.length === 0) {
                    ctx.stderr('E: No packages specified\n');
                    return 100;
                }
                for (const p of pkgNames) {
                    const info = state.packages[p];
                    if (!info || !info.installed) {
                        ctx.stderr(`Package '${p}' is not installed, so not removed\n`);
                        continue;
                    }
                    await streamLine(`Removing ${p} (${info.version}) ...`, 70);
                    info.installed = false;
                }
                saveState();
                return 0;
            }

            ctx.stderr(`E: Invalid operation ${action}\n`);
            return 100;
        },

        dpkg: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            if (flags.has('l')) {
                ctx.stdout('Desired=Unknown/Install/Remove/Purge/Hold\n| Status=Not/Inst/Conf-files/Unpacked/halF-conf/Half-inst/trig-aWait/Trig-pend\n||/ Name                 Version                  Architecture Description\n+++-====================-========================-============-=========================================\n');
                for (const [name, info] of Object.entries(state.packages)) {
                    if (!info.installed) continue;
                    ctx.stdout(`ii  ${name.padEnd(20)} ${info.version.slice(0, 24).padEnd(24)} amd64        ${info.desc.slice(0, 42)}\n`);
                }
                return 0;
            }
            if (flags.has('s') && positional[0]) {
                const info = state.packages[positional[0]];
                if (!info || !info.installed) {
                    ctx.stderr(`dpkg-query: package '${positional[0]}' is not installed and no information is available\n`);
                    return 1;
                }
                ctx.stdout(`Package: ${positional[0]}\nStatus: install ok installed\nSection: ${info.section}\nArchitecture: amd64\nVersion: ${info.version}\nDescription: ${info.desc}\n`);
                return 0;
            }
            if (flags.has('L') && positional[0]) {
                const info = state.packages[positional[0]];
                if (!info || !info.installed) {
                    ctx.stderr(`dpkg-query: package '${positional[0]}' is not installed\n`);
                    return 1;
                }
                ctx.stdout(`/.\n/usr\n/usr/bin\n`);
                for (const b of info.bins) ctx.stdout(`/usr/bin/${b}\n`);
                return 0;
            }
            ctx.stderr('dpkg: need an action option (-l, -s, -L)\n');
            return 2;
        },
        // ---- SYSTEM, PROCESSES & SERVICES ----
        uname: (ctx) => {
            const { flags } = parseFlags(ctx.args);
            const all = flags.has('a');
            const s = 'Linux';
            const n = state.hostname;
            const r = '6.8.0-49-generic';
            const v = '#49-Ubuntu SMP PREEMPT_DYNAMIC Mon Nov 18 14:22:01 UTC 2026';
            const m = 'x86_64';
            const o = 'GNU/Linux';
            if (all) { ctx.stdout(`${s} ${n} ${r} ${v} ${m} ${m} ${m} ${o}\n`); return 0; }
            const parts = [];
            if (flags.has('s') || ctx.args.length === 0) parts.push(s);
            if (flags.has('n')) parts.push(n);
            if (flags.has('r')) parts.push(r);
            if (flags.has('v')) parts.push(v);
            if (flags.has('m')) parts.push(m);
            if (flags.has('o')) parts.push(o);
            ctx.stdout((parts.length ? parts.join(' ') : s) + '\n');
            return 0;
        },

        lsb_release: (ctx) => {
            const { flags } = parseFlags(ctx.args);
            if (flags.has('d')) { ctx.stdout('Description:\tUbuntu 24.04.1 LTS\n'); return 0; }
            if (flags.has('r')) { ctx.stdout('Release:\t24.04\n'); return 0; }
            if (flags.has('c')) { ctx.stdout('Codename:\tnoble\n'); return 0; }
            if (flags.has('i')) { ctx.stdout('Distributor ID:\tUbuntu\n'); return 0; }
            ctx.stdout('No LSB modules are available.\nDistributor ID:\tUbuntu\nDescription:\tUbuntu 24.04.1 LTS\nRelease:\t24.04\nCodename:\tnoble\n');
            return 0;
        },

        neofetch: (ctx) => {
            const upSec = Math.max(1, Math.floor((Date.now() - state.bootTime) / 1000));
            const mins = Math.floor(upSec / 60);
            const secs = upSec % 60;
            const pkgCount = Object.values(state.packages).filter(p => p.installed).length;
            const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) ? navigator.hardwareConcurrency : 4;
            const res = (typeof window !== 'undefined') ? `${window.innerWidth}x${window.innerHeight}` : '1920x1080';

            const art = [
                `${ANSI.BRIGHT_CYAN}        .--.         ${ANSI.RESET}`,
                `${ANSI.BRIGHT_CYAN}       |${ANSI.BRIGHT_WHITE}o${ANSI.BRIGHT_YELLOW}_${ANSI.BRIGHT_WHITE}o ${ANSI.BRIGHT_CYAN}|        ${ANSI.RESET}`,
                `${ANSI.BRIGHT_CYAN}       |${ANSI.BRIGHT_YELLOW}:_/${ANSI.BRIGHT_CYAN} |        ${ANSI.RESET}`,
                `${ANSI.BRIGHT_CYAN}      //   \\ \\       ${ANSI.RESET}`,
                `${ANSI.BRIGHT_CYAN}     (|     | )      ${ANSI.RESET}`,
                `${ANSI.BRIGHT_CYAN}    /'\\_   _/\`\\      ${ANSI.RESET}`,
                `${ANSI.BRIGHT_CYAN}    \\___)=(___/      ${ANSI.RESET}`,
                `                     `,
                `                     `,
                `                     `,
                `                     `,
                `                     `
            ];
            const info = [
                `${ANSI.BOLD}${ANSI.BRIGHT_CYAN}${state.user}${ANSI.RESET}@${ANSI.BOLD}${ANSI.BRIGHT_CYAN}${state.hostname}${ANSI.RESET}`,
                `${ANSI.DIM}-----------------${ANSI.RESET}`,
                `${ANSI.BOLD}${ANSI.BRIGHT_CYAN}OS${ANSI.RESET}: Ubuntu 24.04.1 LTS x86_64`,
                `${ANSI.BOLD}${ANSI.BRIGHT_CYAN}Kernel${ANSI.RESET}: 6.8.0-49-generic`,
                `${ANSI.BOLD}${ANSI.BRIGHT_CYAN}Uptime${ANSI.RESET}: ${mins} mins, ${secs} secs`,
                `${ANSI.BOLD}${ANSI.BRIGHT_CYAN}Packages${ANSI.RESET}: ${pkgCount} (dpkg)`,
                `${ANSI.BOLD}${ANSI.BRIGHT_CYAN}Shell${ANSI.RESET}: bash 5.2.21`,
                `${ANSI.BOLD}${ANSI.BRIGHT_CYAN}Resolution${ANSI.RESET}: ${res}`,
                `${ANSI.BOLD}${ANSI.BRIGHT_CYAN}Theme${ANSI.RESET}: ${state.theme}`,
                `${ANSI.BOLD}${ANSI.BRIGHT_CYAN}CPU${ANSI.RESET}: Intel i7-13700H (${cores}) @ 2.40GHz`,
                `${ANSI.BOLD}${ANSI.BRIGHT_CYAN}Memory${ANSI.RESET}: 2201MiB / 7952MiB`,
                `${ANSI.RED}███${ANSI.GREEN}███${ANSI.YELLOW}███${ANSI.BLUE}███${ANSI.MAGENTA}███${ANSI.CYAN}███${ANSI.WHITE}███${ANSI.RESET}`
            ];
            for (let i = 0; i < info.length; i++) {
                ctx.stdout((art[i] || '                     ') + info[i] + '\n');
            }
            return 0;
        },

        hostname: (ctx) => {
            if (ctx.args[0]) {
                if (ctx.user !== 'root') {
                    ctx.stderr('hostname: you must be root to change the host name\n');
                    return 1;
                }
                state.hostname = ctx.args[0];
                state.env.HOSTNAME = state.hostname;
                writeFile('/etc/hostname', state.hostname + '\n', 'root', false);
                saveState();
                return 0;
            }
            ctx.stdout(state.hostname + '\n');
            return 0;
        },

        hostnamectl: (ctx) => {
            if (ctx.args[0] === 'set-hostname' && ctx.args[1]) {
                if (ctx.user !== 'root') { ctx.stderr('Failed to set hostname: Access denied\n'); return 1; }
                state.hostname = ctx.args[1];
                state.env.HOSTNAME = state.hostname;
                writeFile('/etc/hostname', state.hostname + '\n', 'root', false);
                saveState();
                return 0;
            }
            ctx.stdout(
                ` Static hostname: ${state.hostname}\n` +
                `       Icon name: computer-vm\n` +
                `         Chassis: vm\n` +
                `      Machine ID: 8e41f0c3a9124e6bb8d9c4f212a034e1\n` +
                `Operating System: Ubuntu 24.04.1 LTS\n` +
                `          Kernel: Linux 6.8.0-49-generic\n` +
                `    Architecture: x86-64\n`
            );
            return 0;
        },

        whoami: (ctx) => { ctx.stdout(ctx.user + '\n'); return 0; },

        id: (ctx) => {
            const target = ctx.args[0] || ctx.user;
            if (target === 'root') ctx.stdout('uid=0(root) gid=0(root) groups=0(root)\n');
            else if (target === 'user') ctx.stdout('uid=1000(user) gid=1000(user) groups=1000(user),4(adm),27(sudo)\n');
            else { ctx.stderr(`id: '${target}': no such user\n`); return 1; }
            return 0;
        },

        groups: (ctx) => {
            const target = ctx.args[0] || ctx.user;
            ctx.stdout((target === 'root' ? 'root' : 'user adm sudo') + '\n');
            return 0;
        },

        who: (ctx) => {
            const t = new Date(state.bootTime).toISOString().slice(0, 16).replace('T', ' ');
            ctx.stdout(`${ctx.user.padEnd(9)}pts/0        ${t} (127.0.0.1)\n`);
            return 0;
        },

        w: (ctx) => {
            const t = new Date().toTimeString().split(' ')[0];
            ctx.stdout(` ${t} up  7 min,  1 user,  load average: 0.14, 0.18, 0.12\nUSER     TTY      FROM             LOGIN@   IDLE   JCPU   PCPU WHAT\n${ctx.user.padEnd(9)}pts/0    127.0.0.1        23:00    0.00s  0.04s  0.00s -bash\n`);
            return 0;
        },

        last: (ctx) => {
            const d = new Date(state.bootTime).toString().slice(0, 21);
            ctx.stdout(`${ctx.user.padEnd(9)}pts/0        127.0.0.1        ${d}   still logged in\nreboot   system boot  6.8.0-49-generic ${d}   still running\n`);
            return 0;
        },

        uptime: (ctx) => {
            const { flags } = parseFlags(ctx.args);
            const upSec = Math.max(1, Math.floor((Date.now() - state.bootTime) / 1000));
            const mins = Math.floor(upSec / 60);
            if (flags.has('p')) {
                ctx.stdout(`up ${mins} minutes\n`);
            } else if (flags.has('s')) {
                ctx.stdout(new Date(state.bootTime).toISOString().slice(0, 19).replace('T', ' ') + '\n');
            } else {
                const now = new Date().toTimeString().split(' ')[0];
                ctx.stdout(` ${now} up ${mins} min,  1 user,  load average: 0.14, 0.18, 0.12\n`);
            }
            return 0;
        },

        date: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            const d = flags.has('u') ? new Date(Date.now() + new Date().getTimezoneOffset() * 60000) : new Date();
            const fmtArg = positional.find(a => a.startsWith('+'));
            if (fmtArg) {
                const pad = (n) => String(n).padStart(2, '0');
                const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                const out = fmtArg.slice(1)
                    .replace(/%Y/g, d.getFullYear())
                    .replace(/%m/g, pad(d.getMonth() + 1))
                    .replace(/%d/g, pad(d.getDate()))
                    .replace(/%H/g, pad(d.getHours()))
                    .replace(/%M/g, pad(d.getMinutes()))
                    .replace(/%S/g, pad(d.getSeconds()))
                    .replace(/%a/g, days[d.getDay()])
                    .replace(/%b/g, months[d.getMonth()])
                    .replace(/%s/g, Math.floor(Date.now() / 1000))
                    .replace(/%F/g, `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`)
                    .replace(/%T/g, `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`);
                ctx.stdout(out + '\n');
            } else {
                ctx.stdout(d.toString() + '\n');
            }
            return 0;
        },

        cal: (ctx) => {
            const now = new Date();
            const year = ctx.args[1] ? parseInt(ctx.args[1], 10) : (ctx.args[0] && ctx.args[0].length === 4 ? parseInt(ctx.args[0], 10) : now.getFullYear());
            const month = (ctx.args[0] && ctx.args[0].length <= 2) ? parseInt(ctx.args[0], 10) - 1 : now.getMonth();
            const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            const title = `${monthNames[month]} ${year}`;
            ctx.stdout(title.padStart(Math.floor((20 + title.length) / 2)) + '\nSu Mo Tu We Th Fr Sa\n');
            const firstDay = new Date(year, month, 1).getDay();
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            let line = '   '.repeat(firstDay);
            for (let day = 1; day <= daysInMonth; day++) {
                const isToday = day === now.getDate() && month === now.getMonth() && year === now.getFullYear();
                const cell = String(day).padStart(2, ' ');
                line += (isToday ? `${ANSI.BG_CYAN}${ANSI.BLACK}${cell}${ANSI.RESET}` : cell) + ' ';
                if ((firstDay + day) % 7 === 0 || day === daysInMonth) {
                    ctx.stdout(line.trimEnd() + '\n');
                    line = '';
                }
            }
            return 0;
        },

        free: (ctx) => {
            const { flags } = parseFlags(ctx.args);
            if (flags.has('h')) {
                ctx.stdout('               total        used        free      shared  buff/cache   available\nMem:           7.8Gi       2.1Gi       3.7Gi       142Mi       2.2Gi       5.6Gi\nSwap:          2.0Gi          0B       2.0Gi\n');
            } else if (flags.has('m')) {
                ctx.stdout('               total        used        free      shared  buff/cache   available\nMem:            7952        2201        3800         142        1950        5774\nSwap:           2048           0        2048\n');
            } else {
                ctx.stdout('               total        used        free      shared  buff/cache   available\nMem:         8142848     2253824     3891200      145408     2296520     5912440\nSwap:        2097148           0     2097148\n');
            }
            return 0;
        },

        lscpu: (ctx) => {
            const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) ? navigator.hardwareConcurrency : 4;
            ctx.stdout(
                `Architecture:             x86_64\n` +
                `CPU op-mode(s):           32-bit, 64-bit\n` +
                `Address sizes:            46 bits physical, 48 bits virtual\n` +
                `Byte Order:               Little Endian\n` +
                `CPU(s):                   ${cores}\n` +
                `On-line CPU(s) list:      0-${cores - 1}\n` +
                `Vendor ID:                GenuineIntel\n` +
                `Model name:               Intel(R) Core(TM) i7-13700H CPU @ 2.40GHz\n` +
                `Virtualization:           VT-x\n` +
                `L1d cache:                384 KiB\n` +
                `L2 cache:                 10 MiB\n` +
                `L3 cache:                 24 MiB\n`
            );
            return 0;
        },

        lsblk: (ctx) => {
            ctx.stdout(
                'NAME        MAJ:MIN RM  SIZE RO TYPE MOUNTPOINTS\n' +
                'nvme0n1     259:0    0   64G  0 disk \n' +
                '├─nvme0n1p1 259:1    0  512M  0 part /boot/efi\n' +
                '└─nvme0n1p2 259:2    0 63.5G  0 part /\n'
            );
            return 0;
        },

        dmesg: (ctx) => {
            ctx.stdout(
                '[    0.000000] Linux version 6.8.0-49-generic (gcc-13 13.2.0) #49-Ubuntu SMP\n' +
                '[    0.142108] ACPI: PM-Timer IO Port: 0x608\n' +
                '[    0.481022] smp: Brought up 1 node, 4 CPUs\n' +
                '[    0.912440] nvme nvme0: pci function 0000:00:04.0\n' +
                '[    1.104912] EXT4-fs (nvme0n1p2): mounted filesystem with ordered data mode.\n' +
                '[    1.450112] systemd[1]: Detected architecture x86-64.\n' +
                '[    2.008914] e1000e 0000:00:03.0 eth0: NIC Link is Up 1000 Mbps Full Duplex\n'
            );
            return 0;
        },

        ps: (ctx) => {
            const argStr = ctx.args.join('');
            const full = argStr.includes('a') || argStr.includes('u') || argStr.includes('x') || argStr.includes('e') || argStr.includes('f');
            if (argStr.includes('u')) {
                ctx.stdout('USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\n');
                for (const p of state.processes) {
                    ctx.stdout(`${p.user.padEnd(12)} ${String(p.pid).padStart(3)}  ${p.cpu.toFixed(1)}  ${p.mem.toFixed(1)} ${String(p.vsz).padStart(6)} ${String(p.rss).padStart(5)} ${p.tty.padEnd(8)} ${p.stat.padEnd(4)} 23:00   ${p.time} ${p.cmd}\n`);
                }
            } else if (full) {
                ctx.stdout('UID          PID    PPID  C STIME TTY          TIME CMD\n');
                for (const p of state.processes) {
                    ctx.stdout(`${p.user.padEnd(12)} ${String(p.pid).padStart(3)} ${String(p.ppid).padStart(7)}  0 23:00 ${p.tty.padEnd(8)} ${p.time.padStart(8)} ${p.cmd}\n`);
                }
            } else {
                ctx.stdout('    PID TTY          TIME CMD\n   1042 pts/0    00:00:00 bash\n   1118 pts/0    00:00:00 ps\n');
            }
            return 0;
        },

        kill: (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            if (flags.has('l')) {
                ctx.stdout(' 1) SIGHUP\t 2) SIGINT\t 3) SIGQUIT\t 9) SIGKILL\t15) SIGTERM\n');
                return 0;
            }
            const pids = positional.filter(a => /^\d+$/.test(a)).map(n => parseInt(n, 10));
            if (pids.length === 0) { ctx.stderr('kill: usage: kill [-s sigspec | -n signum | -sigspec] pid\n'); return 2; }
            for (const pid of pids) {
                const idx = state.processes.findIndex(p => p.pid === pid);
                if (idx === -1) { ctx.stderr(`bash: kill: (${pid}) - No such process\n`); return 1; }
                const proc = state.processes[idx];
                if (ctx.user !== 'root' && proc.user !== ctx.user) {
                    ctx.stderr(`bash: kill: (${pid}) - Operation not permitted\n`);
                    return 1;
                }
                if (pid <= 2) { ctx.stderr(`bash: kill: (${pid}) - Operation not permitted\n`); return 1; }
                if (proc.service && state.services[proc.service]) {
                    state.services[proc.service].active = false;
                    state.services[proc.service].pid = 0;
                }
                state.processes.splice(idx, 1);
            }
            saveState();
            return 0;
        },

        pkill: (ctx) => {
            const pattern = ctx.args.filter(a => !a.startsWith('-'))[0];
            if (!pattern) { ctx.stderr('pkill: missing pattern\n'); return 1; }
            let killed = 0;
            for (let i = state.processes.length - 1; i >= 0; i--) {
                const p = state.processes[i];
                if (p.pid > 2 && p.cmd.includes(pattern) && (ctx.user === 'root' || p.user === ctx.user)) {
                    state.processes.splice(i, 1);
                    killed++;
                }
            }
            return killed > 0 ? 0 : 1;
        },

        killall: (ctx) => COMMANDS.pkill(ctx),

        systemctl: (ctx) => {
            const action = ctx.args[0] || 'list-units';
            let unit = ctx.args[1] || '';
            unit = unit.replace(/\.service$/, '');

            if (action === 'list-units' || action === 'list-unit-files') {
                ctx.stdout('  UNIT                      LOAD   ACTIVE SUB     DESCRIPTION\n');
                for (const [name, svc] of Object.entries(state.services)) {
                    const dot = svc.active ? `${ANSI.GREEN}●${ANSI.RESET}` : ' ';
                    const act = svc.active ? `${ANSI.GREEN}active${ANSI.RESET} ` : 'inactive';
                    const sub = svc.active ? 'running' : 'dead   ';
                    ctx.stdout(`${dot} ${(name + '.service').padEnd(25)} loaded ${act} ${sub} ${svc.desc}\n`);
                }
                return 0;
            }

            const svc = state.services[unit];
            if (!svc) {
                ctx.stderr(`Unit ${unit}.service could not be found.\n`);
                return 4;
            }

            if (action === 'status') {
                const dot = svc.active ? `${ANSI.GREEN}●${ANSI.RESET}` : '○';
                const stateStr = svc.active
                    ? `${ANSI.BOLD}${ANSI.GREEN}active (running)${ANSI.RESET} since ${new Date(svc.since || state.bootTime).toUTCString()}`
                    : `${ANSI.DIM}inactive (dead)${ANSI.RESET}`;
                ctx.stdout(
                    `${dot} ${unit}.service - ${svc.desc}\n` +
                    `     Loaded: loaded (/lib/systemd/system/${unit}.service; ${svc.enabled ? 'enabled' : 'disabled'}; preset: enabled)\n` +
                    `     Active: ${stateStr}\n` +
                    (svc.active && svc.pid ? `   Main PID: ${svc.pid} (${unit})\n     Memory: ${svc.mem}\n` : '')
                );
                return svc.active ? 0 : 3;
            }

            if (ctx.user !== 'root') {
                ctx.stderr(`Failed to ${action} ${unit}.service: Interactive authentication required.\n`);
                return 1;
            }

            if (action === 'start' || action === 'restart') {
                svc.active = true;
                svc.since = Date.now();
                if (!svc.pid) svc.pid = state.nextPid++;
                if (!state.processes.some(p => p.service === unit)) {
                    state.processes.push({ pid: svc.pid, ppid: 1, user: 'root', cpu: 0.1, mem: 0.3, vsz: 42100, rss: 11200, tty: '?', stat: 'Ss', time: '0:00', cmd: `/usr/sbin/${unit}`, service: unit });
                }
                appendLog('/var/log/syslog', `${logTimestamp()} ${state.hostname} systemd[1]: Started ${unit}.service - ${svc.desc}.`);
                saveState();
                return 0;
            }
            if (action === 'stop') {
                svc.active = false;
                state.processes = state.processes.filter(p => p.service !== unit);
                svc.pid = 0;
                appendLog('/var/log/syslog', `${logTimestamp()} ${state.hostname} systemd[1]: Stopped ${unit}.service - ${svc.desc}.`);
                saveState();
                return 0;
            }
            if (action === 'enable') { svc.enabled = true; ctx.stdout(`Created symlink /etc/systemd/system/multi-user.target.wants/${unit}.service.\n`); saveState(); return 0; }
            if (action === 'disable') { svc.enabled = false; ctx.stdout(`Removed "/etc/systemd/system/multi-user.target.wants/${unit}.service".\n`); saveState(); return 0; }
            ctx.stderr(`Unknown command verb '${action}'.\n`);
            return 1;
        },

        journalctl: (ctx) => {
            const { opts } = parseFlags(ctx.args, new Set(['n', 'u']));
            const sysLog = getNode('/var/log/syslog', true);
            let lines = sysLog ? sysLog.content.trim().split('\n') : [];
            if (opts.u) {
                const u = opts.u.replace(/\.service$/, '');
                lines = lines.filter(l => l.toLowerCase().includes(u.toLowerCase()));
            }
            if (opts.n) lines = lines.slice(-parseInt(opts.n, 10));
            ctx.stdout(lines.join('\n') + (lines.length ? '\n' : ''));
            return 0;
        },

        env: (ctx) => {
            for (const [k, v] of Object.entries(ctx.env)) ctx.stdout(`${k}=${v}\n`);
            return 0;
        },

        printenv: (ctx) => {
            if (ctx.args.length === 0) return COMMANDS.env(ctx);
            let code = 0;
            for (const k of ctx.args) {
                if (ctx.env[k] !== undefined) ctx.stdout(ctx.env[k] + '\n');
                else code = 1;
            }
            return code;
        },

        export: (ctx) => {
            if (ctx.args.length === 0) {
                for (const [k, v] of Object.entries(state.env)) ctx.stdout(`declare -x ${k}="${v}"\n`);
                return 0;
            }
            for (const arg of ctx.args) {
                const eq = arg.indexOf('=');
                if (eq !== -1) {
                    state.env[arg.slice(0, eq)] = arg.slice(eq + 1);
                }
            }
            return 0;
        },

        unset: (ctx) => {
            for (const k of ctx.args) delete state.env[k];
            return 0;
        },

        alias: (ctx) => {
            if (ctx.args.length === 0) {
                for (const [k, v] of Object.entries(state.aliases)) ctx.stdout(`alias ${k}='${v}'\n`);
                return 0;
            }
            for (const arg of ctx.args) {
                const eq = arg.indexOf('=');
                if (eq !== -1) {
                    state.aliases[arg.slice(0, eq)] = arg.slice(eq + 1);
                } else if (state.aliases[arg]) {
                    ctx.stdout(`alias ${arg}='${state.aliases[arg]}'\n`);
                } else {
                    ctx.stderr(`bash: alias: ${arg}: not found\n`);
                    return 1;
                }
            }
            saveState();
            return 0;
        },

        unalias: (ctx) => {
            for (const k of ctx.args) delete state.aliases[k];
            saveState();
            return 0;
        },

        which: (ctx) => {
            if (ctx.args.length === 0) return 1;
            let code = 0;
            for (const name of ctx.args) {
                let found = null;
                for (const dir of ['/usr/local/sbin', '/usr/local/bin', '/usr/sbin', '/usr/bin', '/sbin', '/bin']) {
                    const node = getNode(`${dir}/${name}`, true);
                    if (node && node.type === 'file' && (node.mode & 0o111)) {
                        found = `${dir}/${name}`;
                        break;
                    }
                }
                if (found) ctx.stdout(found + '\n');
                else if (COMMANDS[name] && isCommandInstalled(name)) ctx.stdout(`/usr/bin/${name}\n`);
                else code = 1;
            }
            return code;
        },

        whereis: (ctx) => {
            for (const name of ctx.args) {
                const hits = [];
                for (const dir of ['/bin', '/sbin', '/usr/bin', '/usr/sbin']) {
                    if (getNode(`${dir}/${name}`, true)) hits.push(`${dir}/${name}`);
                }
                ctx.stdout(`${name}:${hits.length ? ' ' + hits.join(' ') : ''}\n`);
            }
            return 0;
        },

        type: (ctx) => {
            let code = 0;
            for (const name of ctx.args) {
                if (state.aliases[name]) ctx.stdout(`${name} is aliased to \`${state.aliases[name]}'\n`);
                else if (['cd', 'echo', 'pwd', 'export', 'unset', 'alias', 'unalias', 'type', 'history', 'exit', 'true', 'false'].includes(name)) ctx.stdout(`${name} is a shell builtin\n`);
                else if (COMMANDS[name] && isCommandInstalled(name)) ctx.stdout(`${name} is /usr/bin/${name}\n`);
                else { ctx.stderr(`bash: type: ${name}: not found\n`); code = 1; }
            }
            return code;
        },

        history: (ctx) => {
            if (ctx.args[0] === '-c') {
                state.history = [];
                saveState();
                return 0;
            }
            if (ctx.args[0] === '-d' && ctx.args[1]) {
                const idx = parseInt(ctx.args[1], 10) - 1;
                if (idx >= 0 && idx < state.history.length) state.history.splice(idx, 1);
                saveState();
                return 0;
            }
            const limit = /^\d+$/.test(ctx.args[0] || '') ? parseInt(ctx.args[0], 10) : state.history.length;
            const start = Math.max(0, state.history.length - limit);
            for (let i = start; i < state.history.length; i++) {
                ctx.stdout(`  ${String(i + 1).padStart(4)}  ${state.history[i]}\n`);
            }
            return 0;
        },

        clear: () => {
            if (hasDOM && dom.output) dom.output.innerHTML = '';
            return 0;
        },

        sleep: async (ctx) => {
            const sec = parseFloat(ctx.args[0] || '0');
            if (Number.isNaN(sec) || sec < 0) {
                ctx.stderr(`sleep: invalid time interval '${ctx.args[0]}'\n`);
                return 1;
            }
            const ok = await sleepMs(sec * 1000, ctx.signal);
            return ok ? 0 : 130;
        },

        watch: async (ctx) => {
            const { opts, positional } = parseFlags(ctx.args, new Set(['n']));
            const interval = opts.n ? parseFloat(opts.n) : 2.0;
            if (positional.length === 0) { ctx.stderr('Usage: watch [-n sec] command\n'); return 1; }
            return openWatch(interval, positional.join(' '));
        },

        reboot: async (ctx) => {
            if (ctx.user !== 'root') {
                ctx.stderr('reboot: must be superuser (use sudo reboot)\n');
                return 1;
            }
            printANSI(`${ANSI.YELLOW}Broadcast message from root@${state.hostname}:\nThe system is going down for reboot NOW!${ANSI.RESET}`);
            await sleepMs(900, ctx.signal);
            if (hasDOM && dom.output) dom.output.innerHTML = '';
            state.bootTime = Date.now();
            state.user = 'user';
            state.userStack = [];
            state.cwd = '/home/user';
            printBootBanner();
            return 0;
        },

        shutdown: async (ctx) => COMMANDS.reboot(ctx),

        'reset-fs': async (ctx) => {
            if (ctx.isTTY && !ctx.args.includes('-y')) {
                const ans = await promptUser('Reset filesystem and packages to default state? [y/N] ');
                if (!/^y(es)?$/i.test(ans.trim())) { ctx.stdout('Aborted.\n'); return 1; }
            }
            state.packages = clonePackages();
            state.fs = createInitialFS(state.packages);
            state.services = createInitialServices();
            state.processes = createInitialProcesses();
            state.cwd = '/home/user';
            state.user = 'user';
            state.userStack = [];
            if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY);
            ctx.stdout('Filesystem restored to clean state.\n');
            return 0;
        },

        // ---- USERS & AUTH ----
        sudo: async (ctx) => {
            const { flags, positional } = parseFlags(ctx.args);
            if (flags.has('k')) {
                state.sudoTimestamp = 0;
                return 0;
            }
            if (flags.has('l')) {
                ctx.stdout(`User ${ctx.user} may run the following commands on ${state.hostname}:\n    (ALL : ALL) ALL\n`);
                return 0;
            }
            const interactiveShell = flags.has('i') || flags.has('s');
            if (!interactiveShell && positional.length === 0) {
                ctx.stderr('usage: sudo [-i | -s | -k | -l] [command]\n');
                return 1;
            }

            if (ctx.user !== 'root' && (Date.now() - state.sudoTimestamp > 300000)) {
                let authed = false;
                for (let attempt = 1; attempt <= 3; attempt++) {
                    const pw = await promptUser(`[sudo] password for ${ctx.user}: `, { hidden: true });
                    if (pw === state.passwords[ctx.user]) {
                        authed = true;
                        state.sudoTimestamp = Date.now();
                        break;
                    }
                    printANSI(attempt === 2 ? 'Sorry, try again. (hint: default password is "user")' : 'Sorry, try again.');
                }
                if (!authed) {
                    appendLog('/var/log/auth.log', `${logTimestamp()} ${state.hostname} sudo: ${ctx.user} : 3 incorrect password attempts ; PWD=${ctx.cwd}`);
                    ctx.stderr('sudo: 3 incorrect password attempts\n');
                    return 1;
                }
            }

            appendLog('/var/log/auth.log', `${logTimestamp()} ${state.hostname} sudo: ${ctx.user} : TTY=pts/0 ; PWD=${ctx.cwd} ; USER=root ; COMMAND=${interactiveShell ? '/bin/bash' : positional.join(' ')}`);

            if (interactiveShell) {
                state.userStack.push({ user: state.user, cwd: state.cwd, env: { ...state.env } });
                state.user = 'root';
                state.env.USER = 'root';
                state.env.HOME = '/root';
                if (flags.has('i')) state.cwd = '/root';
                state.env.PWD = state.cwd;
                return 0;
            }

            const prevUser = state.user;
            const prevHome = state.env.HOME;
            state.user = 'root';
            state.env.USER = 'root';
            state.env.HOME = '/root';
            try {
                const res = await runCommandLine(positional.map(a => /[\s"'$`\\]/.test(a) ? JSON.stringify(a) : a).join(' '), {
                    captureOnly: ctx.isPiped,
                    env: state.env
                });
                if (ctx.isPiped) {
                    ctx.stdout(res.stdout);
                    ctx.stderr(res.stderr);
                }
                return res.exitCode;
            } finally {
                state.user = prevUser;
                state.env.USER = prevUser;
                state.env.HOME = prevHome;
            }
        },

        su: async (ctx) => {
            const args = ctx.args.filter(a => a !== '-' && a !== '-l');
            const target = args[0] || 'root';
            if (target !== 'root' && target !== 'user') {
                ctx.stderr(`su: user ${target} does not exist or the user entry does not contain all the required fields\n`);
                return 1;
            }
            if (ctx.user !== 'root') {
                const pw = await promptUser('Password: ', { hidden: true });
                if (pw !== state.passwords[target]) {
                    ctx.stderr('su: Authentication failure\n');
                    return 1;
                }
            }
            state.userStack.push({ user: state.user, cwd: state.cwd, env: { ...state.env } });
            state.user = target;
            state.env.USER = target;
            state.env.LOGNAME = target;
            state.env.HOME = getHomeForUser(target);
            if (ctx.args.includes('-') || ctx.args.includes('-l')) {
                state.cwd = state.env.HOME;
                state.env.PWD = state.cwd;
            }
            return 0;
        },

        passwd: async (ctx) => {
            const target = (ctx.user === 'root' && ctx.args[0]) ? ctx.args[0] : ctx.user;
            if (!state.passwords[target]) {
                ctx.stderr(`passwd: user '${target}' does not exist\n`);
                return 1;
            }
            if (ctx.user !== 'root') {
                const curr = await promptUser('Current password: ', { hidden: true });
                if (curr !== state.passwords[target]) {
                    ctx.stderr('passwd: Authentication token manipulation error\n');
                    return 1;
                }
            }
            const np1 = await promptUser('New password: ', { hidden: true });
            const np2 = await promptUser('Retype new password: ', { hidden: true });
            if (np1 !== np2) {
                ctx.stderr('Sorry, passwords do not match.\npasswd: password unchanged\n');
                return 1;
            }
            state.passwords[target] = np1;
            saveState();
            ctx.stdout('passwd: password updated successfully\n');
            return 0;
        },

        exit: (ctx) => {
            if (state.userStack.length > 0) {
                const prev = state.userStack.pop();
                state.user = prev.user;
                state.cwd = prev.cwd;
                state.env = prev.env;
                ctx.stdout('logout\n');
                return 0;
            }
            state.loggedOut = true;
            ctx.stdout('logout\n[Process completed - press Enter to start a new session]\n');
            return 0;
        },

        logout: (ctx) => COMMANDS.exit(ctx),

        // ---- NETWORKING ----
        ping: async (ctx) => {
            const { opts, positional } = parseFlags(ctx.args, new Set(['c']));
            const host = positional[0];
            if (!host) { ctx.stderr('ping: usage error: Destination address required\n'); return 1; }
            const count = opts.c ? parseInt(opts.c, 10) : 4;
            const ip = (host === 'localhost' || host === '127.0.0.1' || host === state.hostname)
                ? '127.0.0.1'
                : `${140 + (host.length * 7) % 80}.${(host.charCodeAt(0) * 3) % 240}.${(host.length * 19) % 240}.${10 + (host.charCodeAt(host.length - 1) % 200)}`;
            const emit = (line) => (ctx.isTTY && !ctx.isPiped) ? printANSI(line) : ctx.stdout(line + '\n');

            emit(`PING ${host} (${ip}) 56(84) bytes of data.`);
            const rtts = [];
            for (let seq = 1; seq <= count; seq++) {
                if (ctx.signal && ctx.signal.aborted) break;
                const ok = await sleepMs(380, ctx.signal);
                if (!ok) break;
                const rtt = ip === '127.0.0.1' ? (0.03 + Math.random() * 0.05) : (11.2 + Math.random() * 9.5);
                rtts.push(rtt);
                emit(`64 bytes from ${ip}: icmp_seq=${seq} ttl=${ip === '127.0.0.1' ? 64 : 118} time=${rtt.toFixed(2)} ms`);
            }
            const min = rtts.length ? Math.min(...rtts).toFixed(3) : '0.000';
            const max = rtts.length ? Math.max(...rtts).toFixed(3) : '0.000';
            const avg = rtts.length ? (rtts.reduce((a, b) => a + b, 0) / rtts.length).toFixed(3) : '0.000';
            emit(`\n--- ${host} ping statistics ---\n${rtts.length} packets transmitted, ${rtts.length} received, 0% packet loss, time ${rtts.length * 380}ms\nrtt min/avg/max/mdev = ${min}/${avg}/${max}/1.124 ms`);
            return 0;
        },

        ifconfig: (ctx) => {
            ctx.stdout(
                'eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500\n' +
                '        inet 192.168.1.42  netmask 255.255.255.0  broadcast 192.168.1.255\n' +
                '        inet6 fe80::215:5dff:fe4a:89c2  prefixlen 64  scopeid 0x20<link>\n' +
                '        ether 02:15:5d:4a:89:c2  txqueuelen 1000  (Ethernet)\n' +
                '        RX packets 18420  bytes 24912040 (24.9 MB)\n' +
                '        TX packets 9412  bytes 1842910 (1.8 MB)\n\n' +
                'lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536\n' +
                '        inet 127.0.0.1  netmask 255.0.0.0\n' +
                '        inet6 ::1  prefixlen 128  scopeid 0x10<host>\n' +
                '        loop  txqueuelen 1000  (Local Loopback)\n'
            );
            return 0;
        },

        ip: (ctx) => {
            const sub = ctx.args[0] || 'addr';
            if (sub.startsWith('r')) {
                ctx.stdout('default via 192.168.1.1 dev eth0 proto dhcp metric 100\n192.168.1.0/24 dev eth0 proto kernel scope link src 192.168.1.42 metric 100\n');
            } else {
                ctx.stdout(
                    '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000\n' +
                    '    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00\n' +
                    '    inet 127.0.0.1/8 scope host lo\n' +
                    '2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc mq state UP group default qlen 1000\n' +
                    '    link/ether 02:15:5d:4a:89:c2 brd ff:ff:ff:ff:ff:ff\n' +
                    '    inet 192.168.1.42/24 brd 192.168.1.255 scope global dynamic eth0\n'
                );
            }
            return 0;
        },

        ss: (ctx) => {
            ctx.stdout('Netid  State   Recv-Q  Send-Q   Local Address:Port     Peer Address:Port  Process\n');
            if (state.services.ssh && state.services.ssh.active) {
                ctx.stdout(`tcp    LISTEN  0       128            0.0.0.0:22            0.0.0.0:*      users:(("sshd",pid=${state.services.ssh.pid || 742},fd=3))\n`);
            }
            if (state.services.nginx && state.services.nginx.active) {
                ctx.stdout(`tcp    LISTEN  0       511            0.0.0.0:80            0.0.0.0:*      users:(("nginx",pid=${state.services.nginx.pid || 891},fd=6))\n`);
            }
            if (state.services.postgresql && state.services.postgresql.active) {
                ctx.stdout(`tcp    LISTEN  0       244          127.0.0.1:5432          0.0.0.0:*      users:(("postgres",pid=${state.services.postgresql.pid || 990},fd=5))\n`);
            }
            return 0;
        },

        netstat: (ctx) => COMMANDS.ss(ctx),

        curl: async (ctx) => {
            const { flags, opts, positional } = parseFlags(ctx.args, new Set(['o', 'X', 'H', 'd']));
            const url = positional[0];
            if (!url) { ctx.stderr('curl: try \'curl --help\' for more information\n'); return 2; }
            const headOnly = flags.has('I');
            const isLocal = /localhost|127\.0\.0\.1/.test(url);
            let body = '';
            let status = '200 OK';
            if (isLocal) {
                if (!state.services.nginx || !state.services.nginx.active) {
                    ctx.stderr(`curl: (7) Failed to connect to localhost port 80 after 0 ms: Couldn't connect to server\n`);
                    return 7;
                }
                const htmlNode = getNode('/var/www/html/index.html', true);
                body = htmlNode ? htmlNode.content : '<h1>nginx</h1>\n';
            } else {
                body = `{\n  "url": "${url}",\n  "status": 200,\n  "server": "cloudflare",\n  "origin": "192.168.1.42"\n}\n`;
            }

            if (headOnly) {
                ctx.stdout(`HTTP/1.1 ${status}\nServer: ${isLocal ? 'nginx/1.24.0 (Ubuntu)' : 'cloudflare'}\nDate: ${new Date().toUTCString()}\nContent-Type: ${isLocal ? 'text/html' : 'application/json'}\nContent-Length: ${body.length}\nConnection: keep-alive\n\n`);
                return 0;
            }
            if (opts.o) {
                writeFile(resolvePath(opts.o, ctx.cwd, ctx.user), body, ctx.user, false);
                return 0;
            }
            ctx.stdout(body);
            return 0;
        },

        wget: async (ctx) => {
            const { opts, positional } = parseFlags(ctx.args, new Set(['O']));
            const url = positional[0];
            if (!url) { ctx.stderr('wget: missing URL\n'); return 1; }
            const fileName = opts.O || (url.split('/').filter(Boolean).pop() || 'index.html');
            const content = `Downloaded from ${url} at ${new Date().toISOString()}\n`;
            writeFile(resolvePath(fileName, ctx.cwd, ctx.user), content, ctx.user, false);
            ctx.stdout(`--${new Date().toISOString().slice(0, 19).replace('T', ' ')}--  ${url}\nConnecting to ${url.replace(/^https?:\/\//, '').split('/')[0]}... connected.\nHTTP request sent, awaiting response... 200 OK\nLength: ${content.length} [text/plain]\nSaving to: '${fileName}'\n\n${fileName}          100%[===================>]     ${content.length}  --.-KB/s    in 0.001s\n\n'${fileName}' saved [${content.length}/${content.length}]\n`);
            return 0;
        },

        dig: (ctx) => {
            const domain = ctx.args.find(a => !a.startsWith('-') && !a.startsWith('+')) || 'ubuntu.com';
            const ip = domain === 'localhost' ? '127.0.0.1' : '185.125.190.29';
            ctx.stdout(
                `; <<>> DiG 9.18.28-0ubuntu0.24.04.1-Ubuntu <<>> ${domain}\n` +
                `;; ANSWER SECTION:\n${domain}.\t\t300\tIN\tA\t${ip}\n\n` +
                `;; Query time: 14 msec\n;; SERVER: 1.1.1.1#53(1.1.1.1) (UDP)\n`
            );
            return 0;
        },

        nslookup: (ctx) => {
            const domain = ctx.args[0] || 'ubuntu.com';
            ctx.stdout(`Server:\t\t1.1.1.1\nAddress:\t1.1.1.1#53\n\nNon-authoritative answer:\nName:\t${domain}\nAddress: 185.125.190.29\n`);
            return 0;
        },

        whois: (ctx) => {
            const domain = ctx.args[0] || 'ubuntu.com';
            ctx.stdout(`Domain Name: ${domain.toUpperCase()}\nRegistry Domain ID: 49218492_DOMAIN_COM-VRSN\nRegistrar: MarkMonitor Inc.\nDNSSEC: signedDelegation\n`);
            return 0;
        },

        ssh: async (ctx) => {
            const target = ctx.args[0];
            if (!target) { ctx.stderr('usage: ssh destination [command]\n'); return 255; }
            ctx.stdout(`ssh: connect to host ${target.split('@').pop()} port 22: Connection timed out (offline sandbox)\n`);
            return 255;
        },

        ufw: (ctx) => {
            const sub = ctx.args[0] || 'status';
            if (sub === 'status') {
                if (!state.ufwEnabled) { ctx.stdout('Status: inactive\n'); return 0; }
                ctx.stdout('Status: active\n\nTo                         Action      From\n--                         ------      ----\n');
                for (const r of state.ufwRules) {
                    ctx.stdout(`${r.port.padEnd(27)}${r.action.padEnd(12)}${r.from}\n`);
                }
                return 0;
            }
            if (ctx.user !== 'root') { ctx.stderr('ERROR: You need to be root to run this script\n'); return 1; }
            if (sub === 'enable') { state.ufwEnabled = true; ctx.stdout('Firewall is active and enabled on system startup\n'); }
            else if (sub === 'disable') { state.ufwEnabled = false; ctx.stdout('Firewall stopped and disabled on system startup\n'); }
            else if ((sub === 'allow' || sub === 'deny') && ctx.args[1]) {
                state.ufwRules.push({ port: ctx.args[1], action: sub.toUpperCase(), from: 'Anywhere' });
                ctx.stdout('Rule added\n');
            }
            saveState();
            return 0;
        },

        // ---- DEV, ARCHIVES, EDITORS & EXTRAS ----
        bash: async (ctx) => COMMANDS.sh(ctx),

        sh: async (ctx) => {
            if (ctx.args[0] === '-c' && ctx.args[1]) {
                const res = await runCommandLine(ctx.args.slice(1).join(' '), { captureOnly: ctx.isPiped, env: ctx.env });
                if (ctx.isPiped) { ctx.stdout(res.stdout); ctx.stderr(res.stderr); }
                return res.exitCode;
            }
            if (ctx.args[0]) {
                const abs = resolvePath(ctx.args[0], ctx.cwd, ctx.user);
                const node = getNode(abs, true);
                if (!node || node.type !== 'file') { ctx.stderr(`bash: ${ctx.args[0]}: No such file or directory\n`); return 127; }
                return execScriptLines(node.content, ctx.args.slice(1), ctx);
            }
            return 0;
        },

        python3: async (ctx) => {
            const evalMiniPython = (code) => {
                const lines = code.split('\n');
                const vars = {
                    sys: { version: '3.12.3 (main, Nov  6 2024, 18:32:19) [GCC 13.2.0]', platform: 'linux' },
                    os: { getcwd: () => ctx.cwd, name: 'posix' },
                    math: Math
                };
                let out = '';
                for (let idx = 0; idx < lines.length; idx++) {
                    const line = lines[idx].trim();
                    if (!line || line.startsWith('#') || line.startsWith('import ')) continue;
                    const forMatch = line.match(/^for\s+(\w+)\s+in\s+range\(([^)]+)\):$/);
                    if (forMatch) {
                        const varName = forMatch[1];
                        const rArgs = forMatch[2].split(',').map(n => parseInt(n.trim(), 10));
                        const start = rArgs.length === 1 ? 0 : rArgs[0];
                        const end = rArgs.length === 1 ? rArgs[0] : rArgs[1];
                        const body = [];
                        while (idx + 1 < lines.length && /^\s+/.test(lines[idx + 1])) {
                            body.push(lines[++idx].trim());
                        }
                        for (let v = start; v < end; v++) {
                            vars[varName] = v;
                            for (const b of body) {
                                out += evalMiniPythonLine(b, vars);
                            }
                        }
                        continue;
                    }
                    out += evalMiniPythonLine(line, vars);
                }
                return out;
            };
            const evalMiniPythonLine = (line, vars) => {
                const assign = line.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/);
                if (assign && !line.startsWith('print(')) {
                    try {
                        const fn = Function(...Object.keys(vars), `return (${assign[2]});`);
                        vars[assign[1]] = fn(...Object.values(vars));
                    } catch (_) {
                        vars[assign[1]] = assign[2].replace(/^['"]|['"]$/g, '');
                    }
                    return '';
                }
                const printM = line.match(/^print\((.*)\)$/);
                if (printM) {
                    let inner = printM[1].trim();
                    if (inner.startsWith('f"') || inner.startsWith("f'")) {
                        const q = inner[1];
                        const body = inner.slice(2, inner.lastIndexOf(q));
                        const rendered = body.replace(/\{([^}]+)\}/g, (_, ex) => {
                            try {
                                return String(Function(...Object.keys(vars), `return (${ex});`)(...Object.values(vars)));
                            } catch (_) { return ex; }
                        });
                        return rendered + '\n';
                    }
                    try {
                        const jsExpr = inner.replace(/sys\.version\.split\(\)\[0\]/g, '"3.12.3"');
                        const val = Function(...Object.keys(vars), `return [${jsExpr}];`)(...Object.values(vars));
                        return val.join(' ') + '\n';
                    } catch (_) {
                        return inner.replace(/^['"]|['"]$/g, '') + '\n';
                    }
                }
                return '';
            };

            if (ctx.args[0] === '-c' && ctx.args[1]) {
                ctx.stdout(evalMiniPython(ctx.args.slice(1).join(' ')));
                return 0;
            }
            if (ctx.args[0] === '--version' || ctx.args[0] === '-V') {
                ctx.stdout('Python 3.12.3\n');
                return 0;
            }
            if (ctx.args[0]) {
                const node = getNode(resolvePath(ctx.args[0], ctx.cwd, ctx.user), true);
                if (!node || node.type !== 'file') { ctx.stderr(`python3: can't open file '${ctx.args[0]}': [Errno 2] No such file or directory\n`); return 2; }
                ctx.stdout(evalMiniPython(node.content));
                return 0;
            }
            if (!ctx.isTTY || ctx.isPiped) {
                ctx.stdout(evalMiniPython(ctx.stdin || ''));
                return 0;
            }
            printANSI('Python 3.12.3 (main, Nov  6 2024, 18:32:19) [GCC 13.2.0] on linux\nType "exit()" or Ctrl+D to quit.');
            while (true) {
                const line = await promptUser('>>> ');
                if (line === null || line.trim() === 'exit()' || line.trim() === 'quit()') break;
                if (line.trim()) {
                    const res = evalMiniPython(line) || evalMiniPython(`print(${line})`);
                    if (res) printANSI(res.replace(/\n$/, ''));
                }
            }
            return 0;
        },

        node: async (ctx) => {
            const runJs = (code) => {
                let logs = '';
                const fakeConsole = {
                    log: (...a) => { logs += a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ') + '\n'; },
                    error: (...a) => { logs += a.join(' ') + '\n'; }
                };
                try {
                    const fn = Function('console', 'process', code);
                    const val = fn(fakeConsole, { platform: 'linux', arch: 'x64', version: 'v18.19.1', cwd: () => ctx.cwd, env: ctx.env });
                    if (val !== undefined && logs === '') logs = String(val) + '\n';
                    return { ok: true, out: logs };
                } catch (err) {
                    return { ok: false, err: err.toString() + '\n' };
                }
            };
            if (ctx.args[0] === '-v' || ctx.args[0] === '--version') { ctx.stdout('v18.19.1\n'); return 0; }
            if (ctx.args[0] === '-e' && ctx.args[1]) {
                const r = runJs(ctx.args.slice(1).join(' '));
                if (r.ok) { ctx.stdout(r.out); return 0; }
                ctx.stderr(r.err); return 1;
            }
            if (ctx.args[0]) {
                const node = getNode(resolvePath(ctx.args[0], ctx.cwd, ctx.user), true);
                if (!node || node.type !== 'file') { ctx.stderr(`node: cannot open '${ctx.args[0]}': No such file\n`); return 1; }
                const r = runJs(node.content);
                if (r.ok) { ctx.stdout(r.out); return 0; }
                ctx.stderr(r.err); return 1;
            }
            if (!ctx.isTTY || ctx.isPiped) {
                const r = runJs(ctx.stdin || '');
                if (r.ok) { ctx.stdout(r.out); return 0; }
                ctx.stderr(r.err); return 1;
            }
            printANSI('Welcome to Node.js v18.19.1.\nType ".exit" to quit.');
            while (true) {
                const line = await promptUser('> ');
                if (line === null || line.trim() === '.exit') break;
                if (line.trim()) {
                    const r = runJs(`return (${line})`);
                    if (r.ok) printANSI(r.out.replace(/\n$/, ''));
                    else {
                        const r2 = runJs(line);
                        printANSI((r2.ok ? r2.out : r2.err).replace(/\n$/, ''));
                    }
                }
            }
            return 0;
        },

        bc: async (ctx) => {
            const evalExpr = (expr) => {
                const clean = expr.trim();
                if (!clean) return '';
                if (!/^[\d\s+\-*/%().^]+$/.test(clean)) return 'syntax error';
                try {
                    const val = Function(`"use strict"; return (${clean.replace(/\^/g, '**')});`)();
                    return String(val);
                } catch (_) { return 'syntax error'; }
            };
            if (ctx.stdin) {
                for (const l of ctx.stdin.trim().split('\n')) ctx.stdout(evalExpr(l) + '\n');
                return 0;
            }
            if (ctx.args.length > 0 && !ctx.args[0].startsWith('-')) {
                ctx.stdout(evalExpr(ctx.args.join(' ')) + '\n');
                return 0;
            }
            printANSI('bc 1.07.1 — Type "quit" to exit.');
            while (true) {
                const line = await promptUser('');
                if (line === null || line.trim() === 'quit') break;
                if (line.trim()) printANSI(evalExpr(line));
            }
            return 0;
        },

        expr: (ctx) => {
            const raw = ctx.args.join(' ');
            if (!/^[\d\s+\-*/%()]+$/.test(raw)) { ctx.stderr('expr: syntax error\n'); return 2; }
            const val = Math.trunc(Function(`"use strict"; return (${raw});`)());
            ctx.stdout(val + '\n');
            return val === 0 ? 1 : 0;
        },

        git: (ctx) => {
            const sub = ctx.args[0];
            if (!sub) { ctx.stdout('usage: git <command> [<args>]\n\nCommands: init, status, add, commit, log, branch, checkout, diff\n'); return 0; }
            const findGitRoot = (start) => {
                let cur = start;
                while (true) {
                    if (getNode(cur === '/' ? '/.git' : `${cur}/.git`, true)) return cur;
                    if (cur === '/') return null;
                    cur = cur.split('/').slice(0, -1).join('/') || '/';
                }
            };

            if (sub === 'init') {
                const gitDir = resolvePath('.git', ctx.cwd, ctx.user);
                if (getNode(gitDir, true)) { ctx.stdout(`Reinitialized existing Git repository in ${gitDir}/\n`); return 0; }
                mkdirVfs(gitDir, ctx.user, true);
                writeFile(`${gitDir}/HEAD`, 'ref: refs/heads/main\n', ctx.user);
                writeFile(`${gitDir}/index.json`, JSON.stringify({ staged: {}, commits: [], branch: 'main', branches: { main: null } }), ctx.user);
                ctx.stdout(`Initialized empty Git repository in ${gitDir}/\n`);
                return 0;
            }

            const root = findGitRoot(ctx.cwd);
            if (!root) {
                ctx.stderr('fatal: not a git repository (or any of the parent directories): .git\n');
                return 128;
            }
            const idxPath = `${root === '/' ? '' : root}/.git/index.json`;
            const idxNode = getNode(idxPath, true);
            const repo = idxNode ? JSON.parse(idxNode.content) : { staged: {}, commits: [], branch: 'main', branches: { main: null } };
            const saveRepo = () => writeFile(idxPath, JSON.stringify(repo, null, 2), ctx.user, false);

            const snapshotWorktree = () => {
                const files = {};
                const rootNode = getNode(root, true);
                const walk = (n, rel) => {
                    for (const [k, c] of Object.entries(n.children)) {
                        if (k === '.git') continue;
                        const p = rel ? `${rel}/${k}` : k;
                        if (c.type === 'file') files[p] = c.content;
                        else if (c.type === 'dir') walk(c, p);
                    }
                };
                walk(rootNode, '');
                return files;
            };

            const headCommit = repo.commits.find(c => c.id === repo.branches[repo.branch]);
            const headFiles = headCommit ? headCommit.files : {};
            const workFiles = snapshotWorktree();

            if (sub === 'status') {
                ctx.stdout(`On branch ${repo.branch}\n`);
                if (repo.commits.length === 0) ctx.stdout('\nNo commits yet\n\n');
                const stagedChanges = [];
                const unstaged = [];
                const untracked = [];
                for (const [f, content] of Object.entries(repo.staged)) {
                    if (headFiles[f] !== content) stagedChanges.push(headFiles[f] === undefined ? `new file:   ${f}` : `modified:   ${f}`);
                }
                for (const [f, content] of Object.entries(workFiles)) {
                    if (repo.staged[f] === undefined && headFiles[f] === undefined) untracked.push(f);
                    else if ((repo.staged[f] ?? headFiles[f]) !== content) unstaged.push(`modified:   ${f}`);
                }
                if (stagedChanges.length) {
                    ctx.stdout('Changes to be committed:\n');
                    stagedChanges.forEach(s => ctx.stdout(`\t${ANSI.GREEN}${s}${ANSI.RESET}\n`));
                }
                if (unstaged.length) {
                    ctx.stdout('\nChanges not staged for commit:\n');
                    unstaged.forEach(s => ctx.stdout(`\t${ANSI.RED}${s}${ANSI.RESET}\n`));
                }
                if (untracked.length) {
                    ctx.stdout('\nUntracked files:\n');
                    untracked.forEach(s => ctx.stdout(`\t${ANSI.RED}${s}${ANSI.RESET}\n`));
                }
                if (!stagedChanges.length && !unstaged.length && !untracked.length) {
                    ctx.stdout('nothing to commit, working tree clean\n');
                }
                return 0;
            }

            if (sub === 'add') {
                const targets = ctx.args.slice(1);
                if (targets.length === 0) { ctx.stderr('Nothing specified, nothing added.\n'); return 1; }
                for (const t of targets) {
                    if (t === '.' || t === '-A') {
                        Object.assign(repo.staged, workFiles);
                    } else {
                        const rel = resolvePath(t, ctx.cwd, ctx.user).slice(root === '/' ? 1 : root.length + 1);
                        if (workFiles[rel] !== undefined) repo.staged[rel] = workFiles[rel];
                        else { ctx.stderr(`fatal: pathspec '${t}' did not match any files\n`); return 128; }
                    }
                }
                saveRepo();
                return 0;
            }

            if (sub === 'commit') {
                const mIdx = ctx.args.indexOf('-m');
                const msg = mIdx !== -1 ? ctx.args[mIdx + 1] : null;
                if (!msg) { ctx.stderr('error: switch `m\' requires a value\n'); return 129; }
                const mergedFiles = { ...headFiles, ...repo.staged };
                const changedCount = Object.keys(repo.staged).filter(k => repo.staged[k] !== headFiles[k]).length;
                if (changedCount === 0 && repo.commits.length > 0) {
                    ctx.stdout('nothing to commit, working tree clean\n');
                    return 1;
                }
                const id = sha256Hex(msg + Date.now()).slice(0, 7);
                const commit = { id, message: msg, author: `${ctx.user} <${ctx.user}@${state.hostname}>`, date: new Date().toUTCString(), parent: repo.branches[repo.branch], files: mergedFiles };
                repo.commits.unshift(commit);
                repo.branches[repo.branch] = id;
                repo.staged = {};
                saveRepo();
                ctx.stdout(`[${repo.branch} ${id}] ${msg}\n ${changedCount} file(s) changed\n`);
                return 0;
            }

            if (sub === 'log') {
                if (repo.commits.length === 0) { ctx.stderr(`fatal: your current branch '${repo.branch}' does not have any commits yet\n`); return 128; }
                const oneline = ctx.args.includes('--oneline');
                for (const c of repo.commits) {
                    if (oneline) ctx.stdout(`${ANSI.YELLOW}${c.id}${ANSI.RESET} ${c.message}\n`);
                    else ctx.stdout(`${ANSI.YELLOW}commit ${c.id}${ANSI.RESET}\nAuthor: ${c.author}\nDate:   ${c.date}\n\n    ${c.message}\n\n`);
                }
                return 0;
            }

            if (sub === 'branch') {
                const newBr = ctx.args[1];
                if (!newBr) {
                    for (const b of Object.keys(repo.branches)) {
                        ctx.stdout(b === repo.branch ? `* ${ANSI.GREEN}${b}${ANSI.RESET}\n` : `  ${b}\n`);
                    }
                    return 0;
                }
                repo.branches[newBr] = repo.branches[repo.branch];
                saveRepo();
                return 0;
            }

            if (sub === 'checkout') {
                const bFlag = ctx.args[1] === '-b';
                const target = bFlag ? ctx.args[2] : ctx.args[1];
                if (!target) { ctx.stderr('git checkout: missing branch\n'); return 1; }
                if (bFlag) repo.branches[target] = repo.branches[repo.branch];
                if (!(target in repo.branches)) { ctx.stderr(`error: pathspec '${target}' did not match any file(s) known to git\n`); return 1; }
                repo.branch = target;
                saveRepo();
                ctx.stdout(`Switched to ${bFlag ? 'a new ' : ''}branch '${target}'\n`);
                return 0;
            }

            if (sub === 'diff') {
                for (const [f, content] of Object.entries(workFiles)) {
                    const base = repo.staged[f] ?? headFiles[f];
                    if (base !== undefined && base !== content) {
                        ctx.stdout(`${ANSI.BOLD}diff --git a/${f} b/${f}${ANSI.RESET}\n${ANSI.RED}-${base.trim()}${ANSI.RESET}\n${ANSI.GREEN}+${content.trim()}${ANSI.RESET}\n`);
                    }
                }
                return 0;
            }

            ctx.stderr(`git: '${sub}' is not a git command.\n`);
            return 1;
        },

        tar: (ctx) => {
            const args = [...ctx.args];
            let mode = null, verbose = false, fileArg = null;
            const targets = [];
            for (let i = 0; i < args.length; i++) {
                const a = args[i];
                if (a.startsWith('-')) {
                    if (a.includes('c')) mode = 'c';
                    if (a.includes('x')) mode = 'x';
                    if (a.includes('t')) mode = 't';
                    if (a.includes('v')) verbose = true;
                    if (a.includes('f')) fileArg = args[++i];
                } else if (!mode && /^[cxtzvjf]+$/.test(a)) {
                    if (a.includes('c')) mode = 'c';
                    if (a.includes('x')) mode = 'x';
                    if (a.includes('t')) mode = 't';
                    if (a.includes('v')) verbose = true;
                    if (a.includes('f')) fileArg = args[++i];
                } else {
                    targets.push(a);
                }
            }
            if (!fileArg || !mode) { ctx.stderr('tar: usage: tar -czf archive.tar.gz [files] | -xzf archive.tar.gz | -tf archive.tar.gz\n'); return 2; }
            const archiveAbs = resolvePath(fileArg, ctx.cwd, ctx.user);

            if (mode === 'c') {
                const bundle = {};
                const pack = (abs, rel) => {
                    const node = getNode(abs, true);
                    if (!node) return;
                    if (node.type === 'file') {
                        bundle[rel] = { type: 'file', content: node.content, mode: node.mode };
                        if (verbose) ctx.stdout(rel + '\n');
                    } else if (node.type === 'dir') {
                        bundle[rel + '/'] = { type: 'dir', mode: node.mode };
                        if (verbose) ctx.stdout(rel + '/\n');
                        for (const k of Object.keys(node.children)) {
                            pack(abs === '/' ? `/${k}` : `${abs}/${k}`, `${rel}/${k}`);
                        }
                    }
                };
                for (const t of targets) pack(resolvePath(t, ctx.cwd, ctx.user), t);
                writeFile(archiveAbs, JSON.stringify({ format: 'ustar-archive', entries: bundle }), ctx.user, false);
                return 0;
            }

            const arcNode = getNode(archiveAbs, true);
            if (!arcNode || arcNode.type !== 'file') { ctx.stderr(`tar: ${fileArg}: Cannot open: No such file or directory\n`); return 2; }
            let parsed;
            try { parsed = JSON.parse(arcNode.content); } catch (_) { ctx.stderr('tar: This does not look like a tar archive\n'); return 2; }

            if (mode === 't') {
                for (const name of Object.keys(parsed.entries || {})) ctx.stdout(name + '\n');
                return 0;
            }
            if (mode === 'x') {
                for (const [rel, item] of Object.entries(parsed.entries || {})) {
                    const dest = resolvePath(rel.replace(/\/$/, ''), ctx.cwd, ctx.user);
                    if (item.type === 'dir') mkdirVfs(dest, ctx.user, true, item.mode);
                    else {
                        const parentDir = dest.split('/').slice(0, -1).join('/') || '/';
                        mkdirVfs(parentDir, ctx.user, true);
                        writeFile(dest, item.content, ctx.user, false);
                    }
                    if (verbose) ctx.stdout(rel + '\n');
                }
                return 0;
            }
            return 0;
        },

        zip: (ctx) => {
            if (ctx.args.length < 2) { ctx.stderr('zip error: Nothing to do!\n'); return 12; }
            const [arc, ...targets] = ctx.args.filter(a => !a.startsWith('-'));
            return COMMANDS.tar({ ...ctx, args: ['-cf', arc, ...targets] });
        },

        unzip: (ctx) => {
            if (!ctx.args[0]) { ctx.stderr('unzip: missing archive\n'); return 1; }
            return COMMANDS.tar({ ...ctx, args: ['-xf', ctx.args[0]] });
        },

        nano: (ctx) => openNano(ctx.args[0]),
        vi: (ctx) => openVim(ctx.args[0]),
        vim: (ctx) => openVim(ctx.args[0]),
        less: (ctx) => {
            if (ctx.args[0]) {
                const node = getNode(resolvePath(ctx.args[0], ctx.cwd, ctx.user), true);
                if (!node || node.type !== 'file') { ctx.stderr(`${ctx.args[0]}: No such file or directory\n`); return 1; }
                return openPager(node.content, ctx.args[0], true);
            }
            return openPager(ctx.stdin || '', '(stdin)', true);
        },
        more: (ctx) => COMMANDS.less(ctx),
        top: () => openTop(false),
        htop: () => openTop(true),
        cmatrix: () => openCmatrix(),

        man: (ctx) => {
            const topic = ctx.args[0];
            if (!topic) { ctx.stderr('What manual page do you want?\nFor example, try \'man ls\'.\n'); return 1; }
            const page = MAN_PAGES[topic] || (COMMANDS[topic]
                ? `${topic.toUpperCase()}(1)                       User Commands                      ${topic.toUpperCase()}(1)\n\nNAME\n       ${topic} - Linux command utility\n\nSYNOPSIS\n       ${topic} [OPTIONS] [ARGS]\n\nDESCRIPTION\n       Standard Linux/GNU utility available in this shell environment.`
                : null);
            if (!page) { ctx.stderr(`No manual entry for ${topic}\n`); return 16; }
            if (ctx.isPiped || !hasDOM) { ctx.stdout(page + '\n'); return 0; }
            return openPager(page, `Manual page ${topic}(1)`, false);
        },

        theme: (ctx) => {
            const name = ctx.args[0];
            if (!name) {
                ctx.stdout(`Current theme: ${ANSI.BOLD}${state.theme}${ANSI.RESET}\nAvailable themes: ${THEMES.join(', ')}\nUsage: theme <name>\n`);
                return 0;
            }
            if (!applyTheme(name)) {
                ctx.stderr(`theme: unknown theme '${name}'. Choose from: ${THEMES.join(', ')}\n`);
                return 1;
            }
            ctx.stdout(`Theme switched to '${name}'.\n`);
            return 0;
        },

        cowsay: (ctx) => {
            const msg = ctx.args.length ? ctx.args.join(' ') : (ctx.stdin ? ctx.stdin.trim() : 'Moo!');
            const bar = '-'.repeat(msg.length + 2);
            ctx.stdout(` ${bar}\n< ${msg} >\n ${bar}\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||\n`);
            return 0;
        },

        figlet: (ctx) => {
            const text = (ctx.args.length ? ctx.args.join(' ') : 'LINUX').toUpperCase();
            const border = '='.repeat(text.length * 4 + 4);
            ctx.stdout(`${ANSI.BRIGHT_CYAN}${border}\n  ${text.split('').join('   ')}  \n${border}${ANSI.RESET}\n`);
            return 0;
        },

        fortune: (ctx) => {
            const quotes = [
                'Talk is cheap. Show me the code. — Linus Torvalds',
                'UNIX is basically a simple operating system, but you have to be a genius to understand the simplicity. — Dennis Ritchie',
                'No tree, it is said, can grow to heaven unless its roots reach down to hell. — Carl Jung',
                'Programs must be written for people to read, and only incidentally for machines to execute. — Hal Abelson',
                'Simplicity is prerequisite for reliability. — Edsger W. Dijkstra'
            ];
            ctx.stdout(quotes[Math.floor(Math.random() * quotes.length)] + '\n');
            return 0;
        },

        sl: (ctx) => {
            ctx.stdout('      ====        ________                ___________\n  _D _|  |_______/        \\__I_I_____===__|_________|\n   |(_)---  |   H\\________/ |   |        =|___ ___|\n   /     |  |   H  |  |     |   |         ||_| |_||\n  |      |  |   H  |__--------------------| [___] |\n  | ________|___H__/__|_____/[][]~\\_______|       |\n  |/ |   |-----------I_____I [][] []  D   |=======|__\n__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__\n |/-=|___|=    ||    ||    ||    |_____/~\\___/        \n  \\_/      \\O=====O=====O=====O_/      \\_/            \n');
            return 0;
        },

        creator: (ctx) => {
            ctx.stdout('Arda Aktan\n');
            return 0;
        },

        help: (ctx) => {
            ctx.stdout(
                `${ANSI.BOLD}GNU bash, version 5.2.21(1)-release (x86_64-pc-linux-gnu)${ANSI.RESET}\n` +
                `Built-in & installed Linux utilities:\n\n` +
                `  ${ANSI.BRIGHT_CYAN}Files & Navigation${ANSI.RESET}: ls, cd, pwd, tree, mkdir, rmdir, touch, cp, mv, rm, ln, stat, file, find, chmod, chown, du, df\n` +
                `  ${ANSI.BRIGHT_CYAN}Text & Pipes${ANSI.RESET}:       cat, tac, head, tail, grep, wc, sort, uniq, cut, tr, sed, awk, diff, tee, xargs, jq, base64, md5sum, sha256sum\n` +
                `  ${ANSI.BRIGHT_CYAN}Editors & Pagers${ANSI.RESET}:   nano, vim, vi, less, more, man\n` +
                `  ${ANSI.BRIGHT_CYAN}System & Services${ANSI.RESET}:  top, htop, ps, kill, pkill, free, lscpu, lsblk, uname, lsb_release, neofetch, systemctl, journalctl, dmesg, watch\n` +
                `  ${ANSI.BRIGHT_CYAN}Packages & Users${ANSI.RESET}:   sudo, su, passwd, apt, apt-get, dpkg, whoami, id, groups, who, w, last\n` +
                `  ${ANSI.BRIGHT_CYAN}Network & Dev${ANSI.RESET}:      ping, ip, ifconfig, ss, netstat, curl, wget, dig, nslookup, ufw, git, python3, node, bash, bc, tar, zip, unzip\n` +
                `  ${ANSI.BRIGHT_CYAN}Shell & UI${ANSI.RESET}:         export, env, alias, history, clear, theme, cmatrix, creator, reset-fs\n\n` +
                `Shortcuts: Tab (autocomplete), Ctrl+R (history search), Ctrl+C (interrupt), Ctrl+L (clear), Ctrl+D (EOF/exit).\n`
            );
            return 0;
        }
    };

    const OPTIONAL_CMD_TO_PKG = {
        cowsay: 'cowsay',
        figlet: 'figlet',
        sl: 'sl',
        fortune: 'fortune-mod',
        nmap: 'nmap',
        tmux: 'tmux',
        whois: 'whois',
        docker: 'docker.io',
        'redis-cli': 'redis-server',
        rg: 'ripgrep'
    };

    const isCommandInstalled = (cmdName) => {
        const pkg = OPTIONAL_CMD_TO_PKG[cmdName];
        if (!pkg) return true;
        return Boolean(state.packages[pkg] && state.packages[pkg].installed);
    };

    // =========================================================================
    // 11. EXECUTION ENGINE (PIPELINES, REDIRECTIONS, SCRIPTS)
    // =========================================================================
    const execScriptLines = async (scriptText, scriptArgs, ctx) => {
        const lines = scriptText.split('\n');
        let lastCode = 0;
        for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line || line.startsWith('#')) continue;
            const res = await runCommandLine(line, { captureOnly: ctx.isPiped, env: ctx.env, positionalArgs: scriptArgs });
            if (ctx.isPiped) {
                ctx.stdout(res.stdout);
                ctx.stderr(res.stderr);
            }
            lastCode = res.exitCode;
        }
        return lastCode;
    };

    const executeSingleStage = async (tokens, stdinData, { captureOnly = false, env = state.env, positionalArgs = [], signal = null, isPiped = false }) => {
        let outBuf = '';
        let errBuf = '';
        let stdoutRedirect = null;
        let stderrRedirect = null;
        let stderrToStdout = false;
        let stdinRedirect = null;

        const wordTokens = [];
        for (let i = 0; i < tokens.length; i++) {
            const tok = tokens[i];
            if (tok.type === 'op') {
                if (tok.value === '2>&1') {
                    stderrToStdout = true;
                } else if (['>', '>>', '2>', '2>>', '<'].includes(tok.value)) {
                    const nextTok = tokens[++i];
                    if (!nextTok || nextTok.type !== 'word') {
                        const msg = "bash: syntax error near unexpected token `newline'\n";
                        if (!captureOnly && !isPiped) printANSI(`${ANSI.BRIGHT_RED}${msg.trimEnd()}${ANSI.RESET}`);
                        return { stdout: '', stderr: msg, exitCode: 2 };
                    }
                    const expandedFiles = await expandWordToken(nextTok, env, positionalArgs, false);
                    const fileTarget = expandedFiles[0];
                    if (tok.value === '<') stdinRedirect = fileTarget;
                    else if (tok.value === '>' || tok.value === '>>') stdoutRedirect = { path: fileTarget, append: tok.value === '>>' };
                    else stderrRedirect = { path: fileTarget, append: tok.value === '2>>' };
                }
            } else {
                wordTokens.push(tok);
            }
        }

        if (stdinRedirect !== null) {
            const absIn = resolvePath(stdinRedirect, state.cwd, state.user);
            const nodeIn = getNode(absIn, true);
            if (!nodeIn || nodeIn.type !== 'file') {
                const msg = `bash: ${stdinRedirect}: No such file or directory\n`;
                if (!captureOnly && !isPiped) printANSI(`${ANSI.BRIGHT_RED}${msg.trimEnd()}${ANSI.RESET}`);
                return { stdout: '', stderr: msg, exitCode: 1 };
            }
            stdinData = nodeIn.content;
        }

        // Handle leading VAR=val assignments
        const tempEnv = { ...env };
        let idx = 0;
        const assignments = [];
        while (idx < wordTokens.length) {
            const segs = wordTokens[idx].segments;
            if (segs.length === 1 && segs[0].quote === null && /^[A-Za-z_][A-Za-z0-9_]*=/.test(segs[0].text)) {
                const rawExp = (await expandWordToken(wordTokens[idx], tempEnv, positionalArgs, false))[0];
                const eq = rawExp.indexOf('=');
                const k = rawExp.slice(0, eq);
                const v = rawExp.slice(eq + 1);
                assignments.push([k, v]);
                tempEnv[k] = v;
                idx++;
            } else {
                break;
            }
        }

        if (idx >= wordTokens.length) {
            for (const [k, v] of assignments) state.env[k] = v;
            return { stdout: '', stderr: '', exitCode: 0 };
        }

        // Expand command word and check aliases
        const cmdExpanded = (await expandWordToken(wordTokens[idx], tempEnv, positionalArgs, false))[0];
        let args = [];
        for (let j = idx + 1; j < wordTokens.length; j++) {
            const expandedList = await expandWordToken(wordTokens[j], tempEnv, positionalArgs, true);
            args.push(...expandedList);
        }

        let cmdName = cmdExpanded;
        if (state.aliases[cmdName]) {
            const aliasTok = tokenizeBash(state.aliases[cmdName]);
            if (aliasTok.tokens && aliasTok.tokens.length > 0) {
                const aliasWords = [];
                for (const t of aliasTok.tokens) {
                    if (t.type === 'word') aliasWords.push(...(await expandWordToken(t, tempEnv, positionalArgs, false)));
                }
                if (aliasWords.length > 0) {
                    cmdName = aliasWords[0];
                    args = [...aliasWords.slice(1), ...args];
                }
            }
        }

        const ctx = {
            args,
            stdin: stdinData,
            env: tempEnv,
            user: state.user,
            cwd: state.cwd,
            isPiped: isPiped || Boolean(stdoutRedirect) || captureOnly,
            isTTY: !captureOnly && !isPiped && !stdoutRedirect,
            signal,
            stdout: (s) => { outBuf += s; },
            stderr: (s) => {
                if (stderrToStdout) outBuf += s;
                else errBuf += s;
            }
        };

        let exitCode = 0;
        if (cmdName.includes('/')) {
            const absScript = resolvePath(cmdName, state.cwd, state.user);
            const node = getNode(absScript, true);
            if (!node) {
                ctx.stderr(`bash: ${cmdName}: No such file or directory\n`);
                exitCode = 127;
            } else if (node.type === 'dir') {
                ctx.stderr(`bash: ${cmdName}: Is a directory\n`);
                exitCode = 126;
            } else if (!(node.mode & 0o111) && state.user !== 'root') {
                ctx.stderr(`bash: ${cmdName}: Permission denied\n`);
                exitCode = 126;
            } else if (node.content.startsWith('#!/usr/bin/env python') || absScript.endsWith('.py')) {
                exitCode = await COMMANDS.python3({ ...ctx, args: [absScript, ...args] });
            } else {
                exitCode = await execScriptLines(node.content, args, ctx);
            }
        } else if (COMMANDS[cmdName] && isCommandInstalled(cmdName)) {
            exitCode = await COMMANDS[cmdName](ctx);
        } else if (OPTIONAL_CMD_TO_PKG[cmdName]) {
            const pkg = OPTIONAL_CMD_TO_PKG[cmdName];
            ctx.stderr(`Command '${cmdName}' not found, but can be installed with:\nsudo apt install ${pkg}\n`);
            exitCode = 127;
        } else {
            ctx.stderr(`bash: ${cmdName}: command not found\n`);
            exitCode = 127;
        }

        if (stdoutRedirect) {
            const resW = writeFile(resolvePath(stdoutRedirect.path, state.cwd, state.user), outBuf, state.user, stdoutRedirect.append);
            if (!resW.ok) {
                errBuf += `bash: ${resW.error}\n`;
                exitCode = 1;
            }
            outBuf = '';
        }
        if (stderrRedirect) {
            writeFile(resolvePath(stderrRedirect.path, state.cwd, state.user), errBuf, state.user, stderrRedirect.append);
            errBuf = '';
        }

        if (!captureOnly && !isPiped) {
            if (outBuf) printANSI(outBuf);
            if (errBuf) printANSI(`${ANSI.BRIGHT_RED}${errBuf}${ANSI.RESET}`);
        }

        return { stdout: outBuf, stderr: errBuf, exitCode };
    };

    const runCommandLine = async (rawInput, opts = {}) => {
        const { captureOnly = false, env = state.env, positionalArgs = [], signal = null } = opts;
        const lexed = tokenizeBash(rawInput);
        if (lexed.error) {
            if (!captureOnly) printANSI(`${ANSI.BRIGHT_RED}${lexed.error}${ANSI.RESET}`);
            state.lastExitCode = 2;
            return { stdout: '', stderr: lexed.error + '\n', exitCode: 2 };
        }
        if (lexed.tokens.length === 0) return { stdout: '', stderr: '', exitCode: 0 };

        const parsed = parseCommandList(lexed.tokens);
        if (parsed.error) {
            if (!captureOnly) printANSI(`${ANSI.BRIGHT_RED}${parsed.error}${ANSI.RESET}`);
            state.lastExitCode = 2;
            return { stdout: '', stderr: parsed.error + '\n', exitCode: 2 };
        }

        let totalStdout = '';
        let totalStderr = '';
        let lastCode = 0;

        for (let i = 0; i < parsed.list.length; i++) {
            const entry = parsed.list[i];
            const prevOp = i > 0 ? parsed.list[i - 1].nextOp : null;
            if (prevOp === '&&' && lastCode !== 0) continue;
            if (prevOp === '||' && lastCode === 0) continue;
            if (signal && signal.aborted) { lastCode = 130; break; }

            let pipeStdin = '';
            const stages = entry.pipeline;
            for (let s = 0; s < stages.length; s++) {
                const isLastStage = s === stages.length - 1;
                const stageRes = await executeSingleStage(stages[s], pipeStdin, {
                    captureOnly: captureOnly || !isLastStage,
                    env,
                    positionalArgs,
                    signal,
                    isPiped: !isLastStage || captureOnly
                });
                pipeStdin = stageRes.stdout;
                lastCode = stageRes.exitCode;
                if (captureOnly && isLastStage) totalStdout += stageRes.stdout;
                totalStderr += stageRes.stderr;
            }
            state.lastExitCode = lastCode;
        }

        return { stdout: totalStdout, stderr: totalStderr, exitCode: lastCode };
    };

    // =========================================================================
    // 12. SMART TAB COMPLETION & READLINE KEYBOARD UX
    // =========================================================================
    const getAllCallableNames = () => {
        const cmds = Object.keys(COMMANDS).filter(isCommandInstalled);
        return [...new Set([...cmds, ...Object.keys(state.aliases)])].sort();
    };

    const getCompletions = (lineBeforeCursor) => {
        // Find current token fragment
        const m = lineBeforeCursor.match(/(?:^|[\s|;&])([^\s|;&]*)$/);
        const fragment = m ? m[1] : '';
        const prefix = lineBeforeCursor.slice(0, lineBeforeCursor.length - fragment.length);
        const beforeTrim = prefix.trimEnd();
        const isFirstWord = beforeTrim === '' || beforeTrim.endsWith('|') || beforeTrim.endsWith('&&') || beforeTrim.endsWith('||') || beforeTrim.endsWith(';') || beforeTrim.endsWith('sudo');

        if (isFirstWord && !fragment.includes('/')) {
            const matches = getAllCallableNames().filter(c => c.startsWith(fragment));
            return { matches, fragment, prefix, isPath: false };
        }

        const slashIdx = fragment.lastIndexOf('/');
        const dirPart = slashIdx >= 0 ? fragment.slice(0, slashIdx + 1) : '';
        const basePart = slashIdx >= 0 ? fragment.slice(slashIdx + 1) : fragment;
        const dirAbs = resolvePath(dirPart || '.', state.cwd, state.user);
        const dirNode = getNode(dirAbs, true);
        if (!dirNode || dirNode.type !== 'dir') return { matches: [], fragment, prefix, isPath: true };

        const showHidden = basePart.startsWith('.');
        const matches = Object.entries(dirNode.children)
            .filter(([name]) => (showHidden || !name.startsWith('.')) && name.startsWith(basePart))
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([name, node]) => dirPart + name + (node.type === 'dir' ? '/' : ''));

        return { matches, fragment, prefix, isPath: true };
    };

    const longestCommonPrefix = (arr) => {
        if (!arr.length) return '';
        let p = arr[0];
        for (let i = 1; i < arr.length; i++) {
            while (!arr[i].startsWith(p)) p = p.slice(0, -1);
        }
        return p;
    };

    let historyCursor = -1;
    let draftInput = '';
    let lastTabLine = '';
    let reverseSearchActive = false;
    let reverseSearchIndex = -1;

    const updateReverseSearch = (resetIndex = true) => {
        if (!hasDOM) return;
        const query = dom.reverseSearchInput.value;
        if (resetIndex) reverseSearchIndex = state.history.length - 1;
        let found = '';
        for (let i = reverseSearchIndex; i >= 0; i--) {
            if (state.history[i].includes(query)) {
                found = state.history[i];
                reverseSearchIndex = i;
                break;
            }
        }
        dom.reverseSearchLabel.textContent = `(reverse-i-search)\`${query}': ${found}`;
        return found;
    };

    const closeReverseSearch = (accept) => {
        if (!hasDOM || !reverseSearchActive) return;
        const matched = updateReverseSearch(false);
        reverseSearchActive = false;
        dom.reverseSearchBar.classList.remove('active');
        if (accept && matched) dom.commandInput.value = matched;
        dom.commandInput.focus();
    };

    const handleSubmitLine = async (rawLine) => {
        if (pendingPromptResolve) {
            pendingPromptResolve(rawLine);
            return;
        }
        if (state.loggedOut) {
            state.loggedOut = false;
            printBootBanner();
            updatePromptUI();
            return;
        }

        const trimmed = rawLine.trim();
        if (!trimmed) {
            printPromptLine('');
            updatePromptUI();
            return;
        }

        const histExp = expandHistoryLine(rawLine);
        if (histExp.error) {
            printPromptLine(rawLine);
            printANSI(`${ANSI.BRIGHT_RED}${histExp.error}${ANSI.RESET}`);
            state.lastExitCode = 1;
            updatePromptUI();
            return;
        }
        const effectiveLine = histExp.expanded;
        if (histExp.changed) {
            printPromptLine(rawLine);
            printANSI(effectiveLine);
        } else {
            printPromptLine(effectiveLine);
        }

        if (state.history[state.history.length - 1] !== effectiveLine.trim()) {
            state.history.push(effectiveLine.trim());
            saveState();
        }
        historyCursor = state.history.length;
        draftInput = '';

        activeAbort = typeof AbortController !== 'undefined' ? new AbortController() : { signal: { aborted: false }, abort() { this.signal.aborted = true; } };
        setBusy(true);
        try {
            await runCommandLine(effectiveLine, { signal: activeAbort.signal });
        } finally {
            activeAbort = null;
            setBusy(false);
            updatePromptUI();
            if (hasDOM && dom.terminal) dom.terminal.scrollTop = dom.terminal.scrollHeight;
        }
    };

    const printBootBanner = () => {
        const nowStr = new Date().toUTCString();
        printANSI(
            `${ANSI.BOLD}${ANSI.BRIGHT_CYAN}Linux 6.8.0-49-generic x86_64${ANSI.RESET} ${ANSI.DIM}(Ubuntu 24.04.1 LTS Noble Numbat)${ANSI.RESET}\n` +
            `${ANSI.DIM}Last login: ${nowStr} from 127.0.0.1 on pts/0${ANSI.RESET}\n` +
            `System load: ${ANSI.GREEN}0.14${ANSI.RESET}  |  Memory: ${ANSI.CYAN}27% of 7.8GiB${ANSI.RESET}  |  Disk: ${ANSI.CYAN}11% of 64G${ANSI.RESET}\n` +
            `${ANSI.DIM}Type 'help' for commands, 'neofetch' for system info, 'theme' to switch theme. (sudo password: user)${ANSI.RESET}\n`
        );
    };

    if (hasDOM) {
        loadState();
        applyTheme(state.theme);

        if (dom.commandInput) {
            dom.commandInput.addEventListener('keydown', (e) => {
                if (reverseSearchActive) return;

                if (e.key === 'Enter') {
                    e.preventDefault();
                    const val = dom.commandInput.value;
                    dom.commandInput.value = '';
                    handleSubmitLine(val);
                    return;
                }

                if (e.ctrlKey && e.key.toLowerCase() === 'c') {
                    e.preventDefault();
                    if (pendingPromptResolve) {
                        dom.inputContainer.classList.remove('password-mode');
                        printANSI('^C');
                        pendingPromptResolve('');
                        return;
                    }
                    if (activeAbort) {
                        activeAbort.abort();
                        printANSI('^C');
                        return;
                    }
                    printPromptLine(dom.commandInput.value + '^C');
                    dom.commandInput.value = '';
                    state.lastExitCode = 130;
                    return;
                }

                if (pendingPromptResolve) return;

                if (e.ctrlKey && e.key.toLowerCase() === 'l') {
                    e.preventDefault();
                    dom.output.innerHTML = '';
                    return;
                }

                if (e.ctrlKey && e.key.toLowerCase() === 'd') {
                    e.preventDefault();
                    if (dom.commandInput.value === '') {
                        handleSubmitLine('exit');
                    }
                    return;
                }

                if (e.ctrlKey && e.key.toLowerCase() === 'r') {
                    e.preventDefault();
                    reverseSearchActive = true;
                    dom.reverseSearchBar.classList.add('active');
                    dom.reverseSearchInput.value = '';
                    updateReverseSearch(true);
                    dom.reverseSearchInput.focus();
                    return;
                }

                if (e.ctrlKey && e.key.toLowerCase() === 'a') {
                    e.preventDefault();
                    dom.commandInput.setSelectionRange(0, 0);
                    return;
                }
                if (e.ctrlKey && e.key.toLowerCase() === 'e') {
                    e.preventDefault();
                    const len = dom.commandInput.value.length;
                    dom.commandInput.setSelectionRange(len, len);
                    return;
                }
                if (e.ctrlKey && e.key.toLowerCase() === 'u') {
                    e.preventDefault();
                    const pos = dom.commandInput.selectionStart;
                    dom.commandInput.value = dom.commandInput.value.slice(pos);
                    dom.commandInput.setSelectionRange(0, 0);
                    return;
                }
                if (e.ctrlKey && e.key.toLowerCase() === 'k') {
                    e.preventDefault();
                    const pos = dom.commandInput.selectionStart;
                    dom.commandInput.value = dom.commandInput.value.slice(0, pos);
                    return;
                }
                if (e.ctrlKey && e.key.toLowerCase() === 'w') {
                    e.preventDefault();
                    const pos = dom.commandInput.selectionStart;
                    const before = dom.commandInput.value.slice(0, pos).replace(/\S+\s*$/, '');
                    dom.commandInput.value = before + dom.commandInput.value.slice(pos);
                    dom.commandInput.setSelectionRange(before.length, before.length);
                    return;
                }

                if (e.key === 'Tab') {
                    e.preventDefault();
                    const val = dom.commandInput.value;
                    const { matches, fragment, prefix, isPath } = getCompletions(val);
                    if (matches.length === 1) {
                        const suffix = (!isPath || !matches[0].endsWith('/')) ? ' ' : '';
                        dom.commandInput.value = prefix + matches[0] + suffix;
                        lastTabLine = '';
                    } else if (matches.length > 1) {
                        const lcp = longestCommonPrefix(matches);
                        if (lcp.length > fragment.length) {
                            dom.commandInput.value = prefix + lcp;
                            lastTabLine = '';
                        } else if (lastTabLine === val) {
                            printPromptLine(val);
                            printANSI(matches.join('  '));
                            lastTabLine = '';
                        } else {
                            lastTabLine = val;
                        }
                    }
                    return;
                }

                if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    if (state.history.length === 0) return;
                    if (historyCursor === -1 || historyCursor === state.history.length) {
                        draftInput = dom.commandInput.value;
                        historyCursor = state.history.length - 1;
                    } else if (historyCursor > 0) {
                        historyCursor--;
                    }
                    dom.commandInput.value = state.history[historyCursor] || '';
                    return;
                }

                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (historyCursor === -1) return;
                    if (historyCursor < state.history.length - 1) {
                        historyCursor++;
                        dom.commandInput.value = state.history[historyCursor];
                    } else {
                        historyCursor = state.history.length;
                        dom.commandInput.value = draftInput;
                    }
                }
            });
        }

        if (dom.reverseSearchInput) {
            dom.reverseSearchInput.addEventListener('input', () => updateReverseSearch(true));
            dom.reverseSearchInput.addEventListener('keydown', (e) => {
                if (e.ctrlKey && e.key.toLowerCase() === 'r') {
                    e.preventDefault();
                    reverseSearchIndex = Math.max(0, reverseSearchIndex - 1);
                    updateReverseSearch(false);
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    const matched = updateReverseSearch(false);
                    closeReverseSearch(true);
                    if (matched) {
                        dom.commandInput.value = '';
                        handleSubmitLine(matched);
                    }
                } else if (e.key === 'Escape' || e.key === 'ArrowRight' || e.key === 'Tab') {
                    e.preventDefault();
                    closeReverseSearch(true);
                } else if (e.ctrlKey && (e.key.toLowerCase() === 'c' || e.key.toLowerCase() === 'g')) {
                    e.preventDefault();
                    closeReverseSearch(false);
                }
            });
        }

        if (dom.terminal) {
            dom.terminal.addEventListener('click', () => {
                if (isAltScreenActive()) return;
                const sel = typeof window !== 'undefined' && window.getSelection ? window.getSelection().toString() : '';
                if (!sel && dom.commandInput) dom.commandInput.focus();
            });
        }

        if (dom.btnTheme) {
            dom.btnTheme.addEventListener('click', () => {
                const idx = THEMES.indexOf(state.theme);
                const next = THEMES[(idx + 1) % THEMES.length];
                applyTheme(next);
            });
        }
        if (dom.btnMaximize) {
            dom.btnMaximize.addEventListener('click', () => {
                dom.body.classList.toggle('maximized');
                dom.win.classList.toggle('maximized');
            });
        }
        if (dom.btnClear) {
            dom.btnClear.addEventListener('click', () => {
                if (dom.output) dom.output.innerHTML = '';
                if (dom.commandInput) dom.commandInput.focus();
            });
        }

        window.addEventListener('DOMContentLoaded', () => {
            printBootBanner();
            updatePromptUI();
            if (dom.commandInput) dom.commandInput.focus();
        });
    }

    // Export test hook when running under Node.js (no effect in normal browser usage unless inspected)
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = {
            state,
            runCommandLine,
            resolvePath,
            getNode,
            getCompletions,
            ansiToHTML,
            sha256Hex,
            md5Hex
        };
    }
})();
