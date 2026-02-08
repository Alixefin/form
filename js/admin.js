// Admin dashboard logic for NERD Form with Dynamic Form Configuration

let allRegistrations = [];
let allConfigs = [];
let currentUser = null;

// All available fields for configuration
const ALL_FIELDS = [
    'email', 'student_role',
    'institution', 'faculty', 'department',
    'programme_category', 'programme_type', 'course', 'title', 'matric_number',
    'first_name', 'middle_name', 'surname', 'sex', 'date_of_birth', 'marital_status', 'nin',
    'country', 'lga', 'town_city', 'contact_address', 'phone_number', 'contact_email',
    'kin_name', 'kin_phone', 'kin_email',
    'supervisor_name', 'supervisor_email', 'supervisor_phone',
    'hod_name', 'hod_email', 'hod_phone',
    'passport', 'id_card', 'school_id_card', 'result', 'project', 'certification'
];

// Check auth state on page load
async function checkAuthState() {
    try {
        const { data: { session } } = await _supabase.auth.getSession();
        if (session) {
            currentUser = session.user;
            showDashboard();
        }
    } catch (error) {
        console.error('Auth check error:', error);
    }
}

// Initialize auth check
checkAuthState();

// Listen for auth state changes
_supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' && session) {
        currentUser = session.user;
        showDashboard();
    } else if (event === 'SIGNED_OUT') {
        currentUser = null;
        location.reload();
    }
});

// Handle login
document.getElementById('loginForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const loginBtn = document.getElementById('loginBtn');
    const loginError = document.getElementById('loginError');

    loginError.style.display = 'none';
    loginBtn.disabled = true;
    loginBtn.textContent = 'Logging in...';

    try {
        const { data, error } = await _supabase.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) throw error;

        if (data && data.session) {
            currentUser = data.user;
            showDashboard();
        } else {
            throw new Error('Login failed. No session returned.');
        }

    } catch (error) {
        console.error('Login error:', error);
        let errorMessage = 'An error occurred. Please try again.';
        if (error.message) {
            if (error.message.includes('Invalid login credentials')) {
                errorMessage = 'Invalid email or password. Please check your credentials.';
            } else {
                errorMessage = error.message;
            }
        }
        loginError.textContent = errorMessage;
        loginError.style.display = 'block';
    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = 'Login';
    }
});

// Show dashboard
function showDashboard() {
    document.getElementById('loginSection').style.display = 'none';
    document.getElementById('dashboardSection').style.display = 'block';
    loadConfigurations();
    loadRegistrations();
}

// Logout
async function logout() {
    await _supabase.auth.signOut();
    location.reload();
}

// Switch tabs
function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

    document.querySelector(`.tab[onclick="switchTab('${tabName}')"]`).classList.add('active');
    document.getElementById(`tab-${tabName}`).classList.add('active');
}

// Toggle all fields
function toggleAllFields() {
    const checked = document.getElementById('selectAllFields').checked;
    ALL_FIELDS.forEach(field => {
        const checkbox = document.getElementById(`field_${field}`);
        if (checkbox) checkbox.checked = checked;
    });
}

// Toggle all required
function toggleAllRequired() {
    const checked = document.getElementById('requireAllFields').checked;
    ALL_FIELDS.forEach(field => {
        const checkbox = document.getElementById(`req_${field}`);
        if (checkbox) checkbox.checked = checked;
    });
}

// Generate form link
async function generateFormLink() {
    const configName = document.getElementById('configName').value.trim();
    if (!configName) {
        alert('Please enter a configuration name');
        return;
    }

    // Collect selected fields and their required status
    const fields = {};
    let hasFields = false;

    ALL_FIELDS.forEach(field => {
        const fieldCheckbox = document.getElementById(`field_${field}`);
        const reqCheckbox = document.getElementById(`req_${field}`);

        if (fieldCheckbox && fieldCheckbox.checked) {
            hasFields = true;
            fields[field] = {
                included: true,
                required: reqCheckbox ? reqCheckbox.checked : false
            };
        }
    });

    if (!hasFields) {
        alert('Please select at least one field');
        return;
    }

    try {
        // Insert into database
        const { data, error } = await _supabase
            .from('form_configs')
            .insert([{
                name: configName,
                fields: fields
            }])
            .select()
            .single();

        if (error) throw error;

        // Generate and show link
        const baseUrl = window.location.origin + window.location.pathname.replace('admin.html', '');
        const formLink = `${baseUrl}form.html?config=${data.id}`;

        document.getElementById('linkInput').value = formLink;
        document.getElementById('generatedLink').style.display = 'block';

        // Reload configurations
        loadConfigurations();

        // Reset form
        document.getElementById('configName').value = '';

    } catch (error) {
        console.error('Error creating config:', error);
        alert('Error creating form configuration: ' + error.message);
    }
}

// Copy link to clipboard
function copyLink() {
    const linkInput = document.getElementById('linkInput');
    linkInput.select();
    document.execCommand('copy');

    const btn = document.querySelector('.btn-copy');
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = 'Copy', 2000);
}

// Load configurations
async function loadConfigurations() {
    const container = document.getElementById('configsList');
    document.getElementById('configsLoading').style.display = 'block';

    try {
        const { data, error } = await _supabase
            .from('form_configs')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        allConfigs = data || [];

        if (allConfigs.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #555; padding: 40px;">No form configurations created yet.</p>';
            return;
        }

        const baseUrl = window.location.origin + window.location.pathname.replace('admin.html', '');

        container.innerHTML = allConfigs.map(config => {
            const fieldCount = Object.keys(config.fields).length;
            const requiredCount = Object.values(config.fields).filter(f => f.required).length;
            const formLink = `${baseUrl}form.html?config=${config.id}`;

            return `
                <div class="config-item">
                    <div>
                        <strong>${config.name}</strong>
                        <div style="font-size: 14px; color: #555; margin-top: 5px;">
                            ${fieldCount} fields (${requiredCount} required) • Created: ${formatDate(config.created_at)}
                        </div>
                    </div>
                    <div class="config-link">
                        <input type="text" value="${formLink}" readonly onclick="this.select()">
                        <button class="btn-copy" onclick="copyConfigLink(this)">Copy</button>
                        <button class="btn-copy" style="background: #fff; color: #000; border: 1px solid #000;" onclick="toggleConfig('${config.id}', ${!config.is_active})">
                            ${config.is_active ? 'Disable' : 'Enable'}
                        </button>
                    </div>
                </div>
            `;
        }).join('');

    } catch (error) {
        console.error('Error loading configs:', error);
        container.innerHTML = '<p style="color: red; text-align: center;">Error loading configurations</p>';
    } finally {
        document.getElementById('configsLoading').style.display = 'none';
    }
}

// Copy config link
function copyConfigLink(btn) {
    const input = btn.previousElementSibling;
    input.select();
    document.execCommand('copy');
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = 'Copy', 2000);
}

// Toggle config active status
async function toggleConfig(configId, isActive) {
    try {
        const { error } = await _supabase
            .from('form_configs')
            .update({ is_active: isActive })
            .eq('id', configId);

        if (error) throw error;
        loadConfigurations();
    } catch (error) {
        console.error('Error toggling config:', error);
        alert('Error updating configuration');
    }
}

// Load registrations
async function loadRegistrations() {
    document.getElementById('tableLoading').style.display = 'block';
    document.getElementById('registrationsTable').innerHTML = '';

    try {
        const { data, error } = await _supabase
            .from('registrations')
            .select('*, form_configs(name)')
            .order('created_at', { ascending: false });

        if (error) throw error;

        allRegistrations = data || [];
        updateStats();
        displayRegistrations(allRegistrations);

    } catch (error) {
        console.error('Error loading registrations:', error);
    } finally {
        document.getElementById('tableLoading').style.display = 'none';
    }
}

// Update statistics
function updateStats() {
    document.getElementById('totalRegistrations').textContent = allRegistrations.length;
    const today = new Date().toISOString().split('T')[0];
    const todayCount = allRegistrations.filter(r =>
        r.created_at && r.created_at.split('T')[0] === today
    ).length;
    document.getElementById('todayRegistrations').textContent = todayCount;
}

// Display registrations
function displayRegistrations(registrations) {
    const tbody = document.getElementById('registrationsTable');

    if (registrations.length === 0) {
        document.getElementById('noData').style.display = 'block';
        tbody.innerHTML = '';
        return;
    }

    document.getElementById('noData').style.display = 'none';

    tbody.innerHTML = registrations.map(reg => `
        <tr>
            <td>${formatDate(reg.created_at)}</td>
            <td>${reg.first_name || ''} ${reg.middle_name || ''} ${reg.surname || ''}</td>
            <td>${reg.email || '-'}</td>
            <td>${reg.matric_number || '-'}</td>
            <td>${reg.form_configs?.name || '-'}</td>
            <td><button class="btn-view" onclick="viewDetails('${reg.id}')">View</button></td>
        </tr>
    `).join('');
}

// Format date
function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-NG', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Filter registrations
function filterRegistrations() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const filtered = allRegistrations.filter(reg => {
        const fullName = `${reg.first_name || ''} ${reg.middle_name || ''} ${reg.surname || ''}`.toLowerCase();
        const email = (reg.email || '').toLowerCase();
        const matric = (reg.matric_number || '').toLowerCase();
        return fullName.includes(searchTerm) || email.includes(searchTerm) || matric.includes(searchTerm);
    });
    displayRegistrations(filtered);
}

// View registration details
function viewDetails(id) {
    const reg = allRegistrations.find(r => r.id === id);
    if (!reg) return;

    const content = document.getElementById('modalContent');

    // Build detail HTML dynamically
    let html = '';

    const sections = {
        'Basic Information': ['email', 'student_role'],
        'Academic Structure': ['institution', 'faculty', 'department'],
        'Programme Details': ['programme_category', 'programme_type', 'course', 'title', 'matric_number'],
        'Personal Information': ['first_name', 'middle_name', 'surname', 'sex', 'date_of_birth', 'marital_status', 'nin'],
        'Contact Information': ['country', 'lga', 'town_city', 'contact_address', 'phone_number', 'contact_email'],
        'Next of Kin': ['kin_name', 'kin_phone', 'kin_email'],
        'Supervisor': ['supervisor_name', 'supervisor_email', 'supervisor_phone'],
        'HOD': ['hod_name', 'hod_email', 'hod_phone'],
        'KYC Documents': ['passport_url', 'id_card_url', 'school_id_card_url', 'result_url', 'project_url', 'certification_url']
    };

    const fieldLabels = {
        email: 'Email', student_role: 'Student Role',
        institution: 'Institution', faculty: 'Faculty', department: 'Department',
        programme_category: 'Programme Category', programme_type: 'Programme Type',
        course: 'Course', title: 'Title', matric_number: 'Matric Number',
        first_name: 'First Name', middle_name: 'Middle Name', surname: 'Surname',
        sex: 'Sex', date_of_birth: 'Date of Birth', marital_status: 'Marital Status', nin: 'NIN',
        country: 'Country', lga: 'LGA', town_city: 'Town/City',
        contact_address: 'Address', phone_number: 'Phone', contact_email: 'Email',
        kin_name: 'Name', kin_phone: 'Phone', kin_email: 'Email',
        supervisor_name: 'Name', supervisor_email: 'Email', supervisor_phone: 'Phone',
        hod_name: 'Name', hod_email: 'Email', hod_phone: 'Phone',
        passport_url: 'Passport', id_card_url: 'ID Card', school_id_card_url: 'School ID Card',
        result_url: 'Result/Certificate', project_url: 'Project', certification_url: 'Certification Page'
    };

    for (const [section, fields] of Object.entries(sections)) {
        const hasValues = fields.some(f => reg[f]);
        if (!hasValues) continue;

        html += `<div class="detail-section"><h3>${section}</h3>`;

        for (const field of fields) {
            const value = reg[field];
            if (value === null || value === undefined || value === '') continue;

            const label = fieldLabels[field] || field;

            if (field.endsWith('_url')) {
                html += `<div class="detail-row">
                    <span class="detail-label">${label}:</span>
                    <span class="detail-value"><a href="${value}" class="doc-link" target="_blank">View Document</a></span>
                </div>`;
            } else if (field === 'date_of_birth') {
                html += `<div class="detail-row">
                    <span class="detail-label">${label}:</span>
                    <span class="detail-value">${formatDate(value)}</span>
                </div>`;
            } else {
                html += `<div class="detail-row">
                    <span class="detail-label">${label}:</span>
                    <span class="detail-value">${value}</span>
                </div>`;
            }
        }

        html += `</div>`;
    }

    content.innerHTML = html;
    document.getElementById('detailModal').style.display = 'block';
}

// Close modal
function closeModal() {
    document.getElementById('detailModal').style.display = 'none';
}

// Close modal on outside click
window.onclick = function (event) {
    const modal = document.getElementById('detailModal');
    if (event.target === modal) closeModal();
};

// Close modal with Escape
document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeModal();
});
