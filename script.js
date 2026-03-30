const INITIAL_HOLES = [200, 400, 100, 324];
let mode = 'fixed';
let memory = [];

// Initialize memory state
function reset() {
    memory = INITIAL_HOLES.map(size => ({
        size: size,
        used: 0,
        id: null
    }));
    logToTerminal("Memory initialized. Partitions: " + INITIAL_HOLES.join("K, ") + "K", "system");
    render();
}

function setMode(newMode) {
    mode = newMode;
    document.getElementById('fixedBtn').classList.toggle('active', mode === 'fixed');
    document.getElementById('varBtn').classList.toggle('active', mode === 'variable');
    document.getElementById('displayTitle').innerText = mode === 'fixed' ? "Static Partitioning" : "Variable Partitioning";
    reset();
}

function render() {
    const track = document.getElementById('track');
    track.innerHTML = '';
    let totalIntFrag = 0;
    let totalExtFrag = 0;
    const totalCapacity = INITIAL_HOLES.reduce((a, b) => a + b, 0);

    memory.forEach(block => {
        const blockDiv = document.createElement('div');
        blockDiv.className = 'block';
        blockDiv.style.width = `${(block.size / totalCapacity) * 100}%`;

        if (block.used > 0) {
            // Process box
            const allocDiv = document.createElement('div');
            allocDiv.className = 'alloc';
            allocDiv.style.width = `${(block.used / block.size) * 100}%`;
            allocDiv.innerHTML = `P-${block.id}<br>${block.used}K`;
            blockDiv.appendChild(allocDiv);

            // Internal Frag (only in Static mode)
            if (mode === 'fixed' && block.used < block.size) {
                const fragDiv = document.createElement('div');
                fragDiv.className = 'internal-frag';
                fragDiv.style.width = `${((block.size - block.used) / block.size) * 100}%`;
                blockDiv.appendChild(fragDiv);
                totalIntFrag += (block.size - block.used);
            }
        } else {
            blockDiv.classList.add('free-hole');
            blockDiv.innerText = `${block.size}K`;
            totalExtFrag += block.size;
        }
        track.appendChild(blockDiv);
    });

    document.getElementById('intFrag').innerText = `${totalIntFrag} KB`;
    document.getElementById('extFrag').innerText = `${totalExtFrag} KB`;
}

function allocate() {
    const size = parseInt(document.getElementById('pSize').value);
    const algo = document.getElementById('algo').value;

    if (!size || size <= 0) return;

    let targetIdx = -1;

    // Search Logic
    if (algo === 'first') {
        targetIdx = memory.findIndex(b => b.used === 0 && b.size >= size);
    } else if (algo === 'best') {
        let minSize = Infinity;
        memory.forEach((b, i) => {
            if (b.used === 0 && b.size >= size && b.size < minSize) {
                minSize = b.size; targetIdx = i;
            }
        });
    } else if (algo === 'worst') {
        let maxSize = -1;
        memory.forEach((b, i) => {
            if (b.used === 0 && b.size >= size && b.size > maxSize) {
                maxSize = b.size; targetIdx = i;
            }
        });
    }

    if (targetIdx !== -1) {
        const pId = Math.floor(Math.random() * 900) + 100;
        const originalBlockSize = memory[targetIdx].size;

        if (mode === 'fixed') {
            memory[targetIdx].used = size;
            memory[targetIdx].id = pId;
            logToTerminal(`Allocated P-${pId} (${size}K) into ${originalBlockSize}K Static slot.`, "success");
        } else {
            const remaining = originalBlockSize - size;
            const newBlocks = [{ size: size, used: size, id: pId }];
            if (remaining > 0) newBlocks.push({ size: remaining, used: 0, id: null });
            
            memory.splice(targetIdx, 1, ...newBlocks);
            logToTerminal(`Split ${originalBlockSize}K hole for P-${pId}. New hole created: ${remaining}K`, "success");
        }
        render();
    } else {
        showModal(`Insufficient contiguous memory for ${size}KB using ${algo} fit.`);
    }
}

function logToTerminal(msg, type) {
    const term = document.getElementById('terminal');
    const line = document.createElement('div');
    line.className = `term-line ${type}`;
    const timestamp = new Date().toLocaleTimeString([], { hour12: false });
    line.innerHTML = `<span style="color:#475569">[${timestamp}]</span> ${msg}`;
    term.prepend(line);
}

function showModal(msg) {
    document.getElementById('modalMsg').innerText = msg;
    document.getElementById('modalOverlay').style.display = 'flex';
    logToTerminal(msg, "error");
}

function closeModal() {
    document.getElementById('modalOverlay').style.display = 'none';
}

// Initial Run
reset();