const serviceLabels = {
    voice: 'Voice',
    sms: 'SMS',
    data: 'Data (Gy/Gx/Policy)',
    refill: 'Refill / Recharge',
    esySy: 'ESy / Sy',
    scap: 'SCAP'
};

// Add a new node entry row
function addNodeEntry() {
    const container = document.getElementById('bhcaEntries');
    const row = document.createElement('div');
    row.className = 'bhca-row';
    row.innerHTML = '<input type="text" class="node-name" placeholder="Node name">' +
        '<input type="number" class="node-bhca" placeholder="BHCA">';
    container.appendChild(row);
    attachListeners();
}

// Remove last node entry
function removeLastNode() {
    const container = document.getElementById('bhcaEntries');
    const rows = container.querySelectorAll('.bhca-row');
    if (rows.length > 1) {
        container.removeChild(rows[rows.length - 1]);
        updateTotalBHCA();
        updateCheckboxes();
    }
}

// Calculate and display total BHCA
function updateTotalBHCA() {
    const bhcaInputs = document.querySelectorAll('.node-bhca');
    let total = 0;
    bhcaInputs.forEach(function(input) {
        const val = parseFloat(input.value);
        if (!isNaN(val)) total += val;
    });
    document.getElementById('totalBHCADisplay').textContent = formatNumber(total);
}

// Update impacted node checkboxes based on entries
function updateCheckboxes() {
    const names = document.querySelectorAll('.node-name');
    const bhcas = document.querySelectorAll('.node-bhca');
    const container = document.getElementById('impactedCheckboxes');
    container.innerHTML = '';

    let hasNodes = false;
    for (let i = 0; i < names.length; i++) {
        const name = names[i].value.trim();
        const bhca = bhcas[i].value.trim();
        if (name || bhca) {
            hasNodes = true;
            const label = name || ('Node ' + (i + 1));
            const bhcaVal = bhca || '0';
            const row = document.createElement('div');
            row.className = 'checkbox-row';
            row.innerHTML = '<input type="checkbox" id="chk_' + i + '" onchange="updateImpactedBHCA()">' +
                '<label for="chk_' + i + '">' + label + ' (' + formatNumber(parseFloat(bhcaVal)) + ')</label>';
            container.appendChild(row);
        }
    }

    if (!hasNodes) {
        container.innerHTML = '<p class="hint">Add nodes above to see them here</p>';
    }
    updateImpactedBHCA();
}

// Calculate impacted BHCA from checked boxes
function updateImpactedBHCA() {
    const checkboxes = document.querySelectorAll('#impactedCheckboxes input[type="checkbox"]');
    const bhcaInputs = document.querySelectorAll('.node-bhca');
    let total = 0;
    checkboxes.forEach(function(cb) {
        if (cb.checked) {
            const index = parseInt(cb.id.replace('chk_', ''));
            const val = parseFloat(bhcaInputs[index].value) || 0;
            total += val;
        }
    });
    document.getElementById('impactedBHCADisplay').textContent = formatNumber(total);
}

// Attach input listeners
function attachListeners() {
    const bhcaInputs = document.querySelectorAll('.node-bhca');
    const nameInputs = document.querySelectorAll('.node-name');

    bhcaInputs.forEach(function(input) {
        input.removeEventListener('input', onBhcaInput);
        input.addEventListener('input', onBhcaInput);
    });

    nameInputs.forEach(function(input) {
        input.removeEventListener('input', onNameInput);
        input.addEventListener('input', onNameInput);
    });
}

function onBhcaInput() {
    updateTotalBHCA();
    updateCheckboxes();
}

function onNameInput() {
    updateCheckboxes();
}

// Main calculation
function calculateImpact() {
    const serviceType = document.getElementById('serviceType').value;

    // Get total BHCA
    const bhcaInputs = document.querySelectorAll('.node-bhca');
    let totalBHCA = 0;
    bhcaInputs.forEach(function(input) {
        const val = parseFloat(input.value);
        if (!isNaN(val)) totalBHCA += val;
    });

    // Get impacted node(s) BHCA
    const checkboxes = document.querySelectorAll('#impactedCheckboxes input[type="checkbox"]');
    const allBhcaInputs = document.querySelectorAll('.node-bhca');
    let impactedNodeBHCA = 0;
    checkboxes.forEach(function(cb) {
        if (cb.checked) {
            const index = parseInt(cb.id.replace('chk_', ''));
            impactedNodeBHCA += parseFloat(allBhcaInputs[index].value) || 0;
        }
    });

    // Get rejection %
    const rejectionPercent = parseFloat(document.getElementById('rejectionPercent').value);

    // Validation
    if (!serviceType) {
        alert('Please select a Service Type.');
        return;
    }
    if (totalBHCA <= 0) {
        alert('Please enter BHCA values for at least one node.');
        return;
    }
    if (impactedNodeBHCA <= 0) {
        alert('Please select at least one impacted node.');
        return;
    }
    if (isNaN(rejectionPercent) || rejectionPercent < 0 || rejectionPercent > 100) {
        alert('Please enter a valid Rejection % (0-100).');
        return;
    }

    // Actual Impacted BHCA = Impacted Node BHCA x (Rejection % / 100)
    const actualImpactedBHCA = impactedNodeBHCA * (rejectionPercent / 100);

    // % Network Impact = (Actual Impacted BHCA / Total Network BHCA) x 100
    const networkImpactPercent = (actualImpactedBHCA / totalBHCA) * 100;

    // Determine severity
    let severityColor, severityText, barColor;
    if (networkImpactPercent === 0) {
        barColor = '#2ecc71';
        severityText = 'NO IMPACT';
        severityColor = '#2ecc71';
    } else if (networkImpactPercent <= 10) {
        barColor = 'linear-gradient(90deg, #2ecc71, #f1c40f)';
        severityText = 'LOW IMPACT';
        severityColor = '#f1c40f';
    } else if (networkImpactPercent <= 25) {
        barColor = 'linear-gradient(90deg, #f1c40f, #e67e22)';
        severityText = 'MODERATE IMPACT';
        severityColor = '#e67e22';
    } else if (networkImpactPercent <= 50) {
        barColor = 'linear-gradient(90deg, #e67e22, #e74c3c)';
        severityText = 'HIGH IMPACT';
        severityColor = '#e74c3c';
    } else {
        barColor = 'linear-gradient(90deg, #e74c3c, #8e44ad)';
        severityText = 'CRITICAL IMPACT';
        severityColor = '#ff4757';
    }

    const clampedImpact = Math.min(networkImpactPercent, 100);

    // Build result HTML
    let html = '<h2>Impact Summary</h2>';
    html += '<div class="result-grid">';
    html += '<div class="result-card"><span class="result-label">Service Type</span><span class="result-value">' + serviceLabels[serviceType] + '</span></div>';
    html += '<div class="result-card"><span class="result-label">Total Network BHCA</span><span class="result-value">' + formatNumber(totalBHCA) + '</span></div>';
    html += '<div class="result-card"><span class="result-label">Impacted Node(s) BHCA</span><span class="result-value">' + formatNumber(impactedNodeBHCA) + '</span></div>';
    html += '<div class="result-card"><span class="result-label">Rejection %</span><span class="result-value">' + rejectionPercent + '%</span></div>';
    html += '<div class="result-card highlight"><span class="result-label">Actual Impacted BHCA</span><span class="result-value">' + formatNumber(actualImpactedBHCA) + '</span></div>';
    html += '<div class="result-card highlight"><span class="result-label">% Network Impact</span><span class="result-value">' + networkImpactPercent.toFixed(2) + '%</span></div>';
    html += '</div>';

    // Node summary table
    html += buildNodeSummaryHTML();

    // Impact bar
    html += '<div class="impact-bar-container"><label>Impact Severity</label>';
    html += '<div class="impact-bar"><div class="impact-fill" style="width:' + clampedImpact + '%; background:' + barColor + ';"></div></div>';
    html += '<span class="severity-text" style="color:' + severityColor + ';">' + severityText + '</span></div>';

    // Calculation breakdown
    html += '<div class="calculation-breakdown">';
    html += '<h3>Calculation</h3>';
    html += '<p>Actual Impacted BHCA = ' + formatNumber(impactedNodeBHCA) + ' × (' + rejectionPercent + ' / 100)</p>';
    html += '<p>Actual Impacted BHCA = <strong>' + formatNumber(actualImpactedBHCA) + '</strong></p>';
    html += '<br>';
    html += '<p>% Network Impact = (' + formatNumber(actualImpactedBHCA) + ' / ' + formatNumber(totalBHCA) + ') × 100</p>';
    html += '<p>% Network Impact = <strong>' + networkImpactPercent.toFixed(2) + '%</strong></p>';
    html += '</div>';

    // Timestamp
    const now = new Date();
    html += '<div class="timestamp">Calculated at: ' + now.toLocaleString() + '</div>';

    document.getElementById('resultSection').innerHTML = html;
}

// Build node summary table HTML
function buildNodeSummaryHTML() {
    const names = document.querySelectorAll('.node-name');
    const bhcas = document.querySelectorAll('.node-bhca');
    const checkboxes = document.querySelectorAll('#impactedCheckboxes input[type="checkbox"]');

    let html = '<div class="node-summary"><table><tr><th>Node</th><th>BHCA</th><th>Status</th></tr>';
    let cbIndex = 0;

    for (let i = 0; i < names.length; i++) {
        const name = names[i].value.trim() || ('Node ' + (i + 1));
        const bhca = parseFloat(bhcas[i].value) || 0;
        if (bhca === 0 && !names[i].value.trim()) continue;

        let isImpacted = false;
        if (cbIndex < checkboxes.length && checkboxes[cbIndex].checked) {
            isImpacted = true;
        }
        cbIndex++;

        const rowClass = isImpacted ? ' class="impacted-row"' : '';
        const status = isImpacted ? '⚠️ IMPACTED' : '✅ Healthy';
        html += '<tr' + rowClass + '><td>' + name + '</td><td>' + formatNumber(bhca) + '</td><td>' + status + '</td></tr>';
    }

    html += '</table></div>';
    return html;
}

// Format large numbers with commas
function formatNumber(num) {
    if (num === undefined || isNaN(num)) return '0';
    return Math.round(num).toLocaleString();
}

// Clear form
function clearForm() {
    document.getElementById('serviceType').value = '';
    document.getElementById('rejectionPercent').value = '';
    document.getElementById('resultSection').innerHTML = '<p class="waiting-text">Results will appear here after calculation</p>';

    document.getElementById('bhcaEntries').innerHTML =
        '<div class="bhca-row">' +
        '<input type="text" class="node-name" placeholder="Node name">' +
        '<input type="number" class="node-bhca" placeholder="BHCA">' +
        '</div>';

    document.getElementById('totalBHCADisplay').textContent = '0';
    document.getElementById('impactedBHCADisplay').textContent = '0';
    document.getElementById('impactedCheckboxes').innerHTML = '<p class="hint">Add nodes above to see them here</p>';

    attachListeners();
}

// Initialize listeners
attachListeners();
