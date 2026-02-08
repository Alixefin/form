// Dynamic Form Logic for NERD Registration

let formConfig = null;
let configId = null;

// Field to input ID mapping
const FIELD_INPUT_MAP = {
    email: 'email',
    student_role: 'studentRole',
    institution: 'institution',
    faculty: 'faculty',
    department: 'department',
    programme_category: 'programmeCategory',
    programme_type: 'programmeType',
    course: 'course',
    title: 'title',
    matric_number: 'matricNumber',
    first_name: 'firstName',
    middle_name: 'middleName',
    surname: 'surname',
    sex: 'sex',
    date_of_birth: 'dateOfBirth',
    marital_status: 'maritalStatus',
    nin: 'nin',
    country: 'country',
    lga: 'lga',
    town_city: 'townCity',
    contact_address: 'contactAddress',
    phone_number: 'phoneNumber',
    contact_email: 'contactEmail',
    kin_name: 'kinName',
    kin_phone: 'kinPhone',
    kin_email: 'kinEmail',
    supervisor_name: 'supervisorName',
    supervisor_email: 'supervisorEmail',
    supervisor_phone: 'supervisorPhone',
    hod_name: 'hodName',
    hod_email: 'hodEmail',
    hod_phone: 'hodPhone',
    passport: 'passport',
    id_card: 'idCard',
    school_id_card: 'schoolIdCard',
    result: 'result',
    project: 'project',
    certification: 'certification'
};

// Section to fields mapping
const SECTION_FIELDS = {
    section_basic: ['email', 'student_role'],
    section_academic: ['institution', 'faculty', 'department'],
    section_programme: ['programme_category', 'programme_type', 'course', 'title', 'matric_number'],
    section_personal: ['first_name', 'middle_name', 'surname', 'sex', 'date_of_birth', 'marital_status', 'nin'],
    section_contact: ['country', 'lga', 'town_city', 'contact_address', 'phone_number', 'contact_email'],
    section_kin: ['kin_name', 'kin_phone', 'kin_email'],
    section_supervisor: ['supervisor_name', 'supervisor_email', 'supervisor_phone'],
    section_hod: ['hod_name', 'hod_email', 'hod_phone'],
    section_kyc: ['passport', 'id_card', 'school_id_card', 'result', 'project', 'certification']
};

// Load form configuration on page load
async function loadFormConfig() {
    console.log('Loading form config...');
    const urlParams = new URLSearchParams(window.location.search);
    configId = urlParams.get('config');

    console.log('Config ID from URL:', configId);

    if (!configId) {
        console.error('No config ID in URL');
        showError();
        return;
    }

    try {
        console.log('Fetching config from Supabase...');
        const { data, error } = await _supabase
            .from('form_configs')
            .select('*')
            .eq('id', configId)
            .eq('is_active', true)
            .single();

        console.log('Supabase response:', { data, error });

        if (error || !data) {
            console.error('Config load error:', error);
            showError();
            return;
        }

        formConfig = data;
        document.getElementById('configId').value = configId;
        console.log('Setting up form with config:', formConfig);
        setupForm();

    } catch (error) {
        console.error('Error loading config:', error);
        showError();
    }
}

// Show error state
function showError() {
    document.getElementById('configLoading').style.display = 'none';
    document.getElementById('errorState').style.display = 'block';
}

// Setup form based on configuration
function setupForm() {
    const fields = formConfig.fields;
    console.log('Fields config:', fields);

    // Hide all groups and stars first
    document.querySelectorAll('[id^="group_"]').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.req-star').forEach(el => el.style.display = 'none');

    // Show only configured fields and set required status
    for (const [fieldName, config] of Object.entries(fields)) {
        if (config.included) {
            const groupId = `group_${fieldName}`;
            const group = document.getElementById(groupId);

            if (group) {
                group.style.display = 'block';
                console.log(`Showing field: ${fieldName}`);

                // Set required attribute
                const inputId = FIELD_INPUT_MAP[fieldName];
                const input = document.getElementById(inputId);

                if (input) {
                    if (config.required) {
                        input.required = true;
                        const star = document.getElementById(`star_${fieldName}`);
                        if (star) star.style.display = 'inline';
                    } else {
                        input.required = false;
                    }
                }
            }
        }
    }

    // Hide empty sections
    for (const [sectionId, sectionFields] of Object.entries(SECTION_FIELDS)) {
        const hasVisibleFields = sectionFields.some(field => {
            const config = fields[field];
            return config && config.included;
        });

        const section = document.getElementById(sectionId);
        if (section) {
            section.style.display = hasVisibleFields ? 'block' : 'none';
        }
    }

    // Show form
    document.getElementById('configLoading').style.display = 'none';
    document.getElementById('registrationForm').style.display = 'block';
    console.log('Form setup complete');
}

// Initialize
document.addEventListener('DOMContentLoaded', function () {
    console.log('DOM loaded, initializing form...');
    loadFormConfig();
});

// Update file name display
function updateFileName(input) {
    console.log('File selected:', input.files[0]?.name);
    const fileName = input.files[0]?.name || '';
    const box = input.closest('.file-upload-box');
    const nameSpan = box.querySelector('.file-name');
    const placeholder = box.querySelector('.file-placeholder');

    if (fileName) {
        nameSpan.textContent = fileName;
        nameSpan.style.display = 'block';
        placeholder.style.display = 'none';
    } else {
        nameSpan.style.display = 'none';
        placeholder.style.display = 'block';
    }
}

// Upload file to Supabase Storage
async function uploadFile(file, folder) {
    if (!file) return null;

    console.log(`Uploading file to ${folder}:`, file.name);
    const fileExt = file.name.split('.').pop();
    const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

    const { data, error } = await _supabase.storage
        .from('kyc-documents')
        .upload(fileName, file);

    if (error) {
        console.error('Upload error:', error);
        throw error;
    }

    const { data: urlData } = _supabase.storage
        .from('kyc-documents')
        .getPublicUrl(fileName);

    console.log('File uploaded, URL:', urlData.publicUrl);
    return urlData.publicUrl;
}

// Handle form submission
async function handleFormSubmit(e) {
    e.preventDefault();
    console.log('Form submit triggered');

    const form = document.getElementById('registrationForm');

    // Validate required fields
    const requiredFields = form.querySelectorAll('[required]');
    let isValid = true;

    requiredFields.forEach(field => {
        // Skip hidden fields
        const group = field.closest('[id^="group_"]');
        if (group && group.style.display === 'none') return;

        if (field.type === 'file') {
            if (field.files.length === 0) {
                isValid = false;
                const box = field.closest('.file-upload-box');
                if (box) box.style.borderColor = 'red';
            } else {
                const box = field.closest('.file-upload-box');
                if (box) box.style.borderColor = '#000';
            }
        } else if (!field.value.trim()) {
            isValid = false;
            field.style.borderColor = 'red';
        } else {
            field.style.borderColor = '#000';
        }
    });

    if (!isValid) {
        alert('Please fill in all required fields');
        return;
    }

    // Show loading
    form.style.display = 'none';
    document.getElementById('loading').style.display = 'block';

    try {
        // Get file references
        const files = {
            passport: document.getElementById('passport')?.files[0],
            idCard: document.getElementById('idCard')?.files[0],
            schoolIdCard: document.getElementById('schoolIdCard')?.files[0],
            result: document.getElementById('result')?.files[0],
            project: document.getElementById('project')?.files[0],
            certification: document.getElementById('certification')?.files[0]
        };

        console.log('Files to upload:', files);

        // Upload files if they exist
        const uploadPromises = Object.entries(files).map(async ([key, file]) => {
            if (!file) return [key, null];
            const folder = key.replace(/([A-Z])/g, '-$1').toLowerCase() + 's';
            const url = await uploadFile(file, folder);
            return [key, url];
        });

        const uploadResults = await Promise.all(uploadPromises);
        const urls = Object.fromEntries(uploadResults);

        console.log('Upload results:', urls);

        // Prepare form data
        const formData = {
            config_id: configId,
            email: document.getElementById('email')?.value || null,
            student_role: document.getElementById('studentRole')?.value || null,
            institution: document.getElementById('institution')?.value || null,
            faculty: document.getElementById('faculty')?.value || null,
            department: document.getElementById('department')?.value || null,
            programme_category: document.getElementById('programmeCategory')?.value || null,
            programme_type: document.getElementById('programmeType')?.value || null,
            course: document.getElementById('course')?.value || null,
            title: document.getElementById('title')?.value || null,
            matric_number: document.getElementById('matricNumber')?.value || null,
            first_name: document.getElementById('firstName')?.value || null,
            middle_name: document.getElementById('middleName')?.value || null,
            surname: document.getElementById('surname')?.value || null,
            sex: document.getElementById('sex')?.value || null,
            date_of_birth: document.getElementById('dateOfBirth')?.value || null,
            marital_status: document.getElementById('maritalStatus')?.value || null,
            nin: document.getElementById('nin')?.value || null,
            country: document.getElementById('country')?.value || null,
            lga: document.getElementById('lga')?.value || null,
            town_city: document.getElementById('townCity')?.value || null,
            contact_address: document.getElementById('contactAddress')?.value || null,
            phone_number: document.getElementById('phoneNumber')?.value || null,
            contact_email: document.getElementById('contactEmail')?.value || null,
            kin_name: document.getElementById('kinName')?.value || null,
            kin_phone: document.getElementById('kinPhone')?.value || null,
            kin_email: document.getElementById('kinEmail')?.value || null,
            supervisor_name: document.getElementById('supervisorName')?.value || null,
            supervisor_email: document.getElementById('supervisorEmail')?.value || null,
            supervisor_phone: document.getElementById('supervisorPhone')?.value || null,
            hod_name: document.getElementById('hodName')?.value || null,
            hod_email: document.getElementById('hodEmail')?.value || null,
            hod_phone: document.getElementById('hodPhone')?.value || null,
            passport_url: urls.passport,
            id_card_url: urls.idCard,
            school_id_card_url: urls.schoolIdCard,
            result_url: urls.result,
            project_url: urls.project,
            certification_url: urls.certification
        };

        console.log('Submitting form data:', formData);

        // Insert into database
        const { data, error } = await _supabase
            .from('registrations')
            .insert([formData]);

        if (error) {
            console.error('Database error:', error);
            throw error;
        }

        console.log('Submission successful');

        // Show success
        document.getElementById('loading').style.display = 'none';
        document.getElementById('successMessage').style.display = 'block';

    } catch (error) {
        console.error('Submission error:', error);
        document.getElementById('loading').style.display = 'none';
        form.style.display = 'block';
        alert('Error: ' + (error.message || 'An error occurred while submitting your registration.'));
    }
}

// Attach form submit handler
document.getElementById('registrationForm').addEventListener('submit', handleFormSubmit);

// Auto-fill contact email from main email
const emailField = document.getElementById('email');
if (emailField) {
    emailField.addEventListener('change', function () {
        const contactEmail = document.getElementById('contactEmail');
        if (contactEmail && !contactEmail.value) {
            contactEmail.value = this.value;
        }
    });
}
