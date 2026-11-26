import './style.css';
import { supabase } from './supabaseClient.js';

const app = document.querySelector('#app');

let currentUser = null;
let students = [];
let courses = [];
let departments = [];
let editingId = null;

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

function showMessage(message, type = '') {
  const box = document.querySelector('#message');
  if (!box) return;

  box.textContent = message;
  box.className = `message ${type}`;
}

function renderLogin() {
  app.innerHTML = `
    <div class="container">
      <div class="card" style="max-width:450px;margin:70px auto;">
        <h1>Student Records System</h1>
        <h2>Operator Login</h2>

        <div id="message"></div>

        <form id="loginForm">
          <label>Email</label>
          <input type="email" id="email" required>

          <label>Password</label>
          <input type="password" id="password" required>

          <button type="submit">Login</button>
        </form>

        <p>Authorized operators only.</p>
      </div>
    </div>
  `;

  document.querySelector('#loginForm').addEventListener('submit', async event => {
    event.preventDefault();

    const email = document.querySelector('#email').value.trim();
    const password = document.querySelector('#password').value;

    const button = event.submitter;
    button.disabled = true;

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    button.disabled = false;

    if (error) {
      showMessage(error.message, 'error');
    }
  });
}

function getCourse(courseId) {
  return courses.find(course =>
    String(course.course_id) === String(courseId)
  );
}

function getDepartment(departmentId) {
  return departments.find(department =>
    String(department.department_id) === String(departmentId)
  );
}

function courseOptions(selectedId = '') {
  return courses.map(course => `
    <option
      value="${course.course_id}"
      ${String(selectedId) === String(course.course_id) ? 'selected' : ''}
    >
      ${escapeHTML(course.course_code || '')}
      - ${escapeHTML(course.course_name || 'Unnamed course')}
    </option>
  `).join('');
}

function renderDashboard() {
  app.innerHTML = `
    <div class="container">

      <div class="topbar">
        <h1>Student Records System</h1>
        <div>
          <span>${escapeHTML(currentUser?.email)}</span>
          <button id="logoutBtn" class="secondary">Sign Out</button>
        </div>
      </div>

      <div id="message"></div>

      <div class="stats">
        <div class="stat">
          Total Students
          <strong>${students.length}</strong>
        </div>
        <div class="stat">
          Total Courses
          <strong>${courses.length}</strong>
        </div>
        <div class="stat">
          Total Departments
          <strong>${departments.length}</strong>
        </div>
      </div>

      <div class="card">
        <h2 id="formTitle">Add Student</h2>

        <form id="studentForm">
          <div class="form-grid">
            <div>
              <label>Student Number</label>
              <input id="studentNo" type="text">
            </div>

            <div>
              <label>Email</label>
              <input id="studentEmail" type="email">
            </div>

            <div>
              <label>First Name</label>
              <input id="firstName" type="text">
            </div>

            <div>
              <label>Last Name</label>
              <input id="lastName" type="text">
            </div>

            <div>
              <label>Year Level</label>
              <input id="yearLevel" type="number" min="1" max="32767">
            </div>

            <div>
              <label>Course</label>
              <select id="courseId">
                <option value="">No course selected</option>
                ${courseOptions()}
              </select>
            </div>
          </div>

          <button type="submit" id="saveBtn">Add Student</button>
          <button type="button" id="cancelBtn" class="secondary hidden">
            Cancel Edit
          </button>
        </form>
      </div>

      <div class="card">
        <h2>Student Records</h2>

        <input
          type="search"
          id="searchInput"
          placeholder="Search student number, name, email, or course..."
        >

        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Student No.</th>
                <th>Name</th>
                <th>Email</th>
                <th>Year</th>
                <th>Course</th>
                <th>Department</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="studentTable"></tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2>Student Report by Course</h2>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Course Code</th>
                <th>Course Name</th>
                <th>Department</th>
                <th>Student Count</th>
              </tr>
            </thead>
            <tbody id="reportTable"></tbody>
          </table>
        </div>
      </div>

    </div>
  `;

  document.querySelector('#logoutBtn').addEventListener('click', async () => {
    const { error } = await supabase.auth.signOut();
    if (error) showMessage(error.message, 'error');
  });

  document.querySelector('#studentForm').addEventListener('submit', saveStudent);

  document.querySelector('#cancelBtn').addEventListener('click', resetForm);

  document.querySelector('#searchInput').addEventListener('input', event => {
    renderStudents(event.target.value);
  });

  renderStudents();
  renderReport();
}

function renderStudents(search = '') {
  const tbody = document.querySelector('#studentTable');
  if (!tbody) return;

  const query = search.toLowerCase();

  const filtered = students.filter(student => {
    const course = getCourse(student.course_code);
    const department = course
      ? getDepartment(course.department_id)
      : null;

    const values = [
      student.student_no,
      student.first_name,
      student.last_name,
      student.email,
      student.course,
      course?.course_code,
      course?.course_name,
      department?.department_name
    ];

    return values.some(value =>
      String(value ?? '').toLowerCase().includes(query)
    );
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr><td colspan="7">No student records found.</td></tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(student => {
    const course = getCourse(student.course_code);
    const department = course
      ? getDepartment(course.department_id)
      : null;

    return `
      <tr>
        <td>${escapeHTML(student.student_no)}</td>
        <td>
          ${escapeHTML(student.first_name)}
          ${escapeHTML(student.last_name)}
        </td>
        <td>${escapeHTML(student.email)}</td>
        <td>${escapeHTML(student.year_level)}</td>
        <td>
          ${escapeHTML(course?.course_code || '')}
          ${escapeHTML(course?.course_name || student.course || 'N/A')}
        </td>
        <td>${escapeHTML(department?.department_name || 'N/A')}</td>
        <td>
          <button data-edit="${student.id}">Edit</button>
          <button class="danger" data-delete="${student.id}">Delete</button>
        </td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('[data-edit]').forEach(button => {
    button.addEventListener('click', () => {
      editStudent(button.dataset.edit);
    });
  });

  tbody.querySelectorAll('[data-delete]').forEach(button => {
    button.addEventListener('click', () => {
      deleteStudent(button.dataset.delete);
    });
  });
}

function renderReport() {
  const tbody = document.querySelector('#reportTable');
  if (!tbody) return;

  tbody.innerHTML = courses.map(course => {
    const department = getDepartment(course.department_id);

    const count = students.filter(student =>
      String(student.course_code) === String(course.course_id)
    ).length;

    return `
      <tr>
        <td>${escapeHTML(course.course_code)}</td>
        <td>${escapeHTML(course.course_name)}</td>
        <td>${escapeHTML(department?.department_name || course.department || 'N/A')}</td>
        <td>${count}</td>
      </tr>
    `;
  }).join('');
}

async function loadData() {
  const [studentResult, courseResult, departmentResult] =
    await Promise.all([
      supabase.from('students').select('*').order('id', { ascending: true }),
      supabase.from('courses').select('*').order('course_id', { ascending: true }),
      supabase.from('departments').select('*').order('department_id', { ascending: true })
    ]);

  if (studentResult.error) throw studentResult.error;
  if (courseResult.error) throw courseResult.error;
  if (departmentResult.error) throw departmentResult.error;

  students = studentResult.data || [];
  courses = courseResult.data || [];
  departments = departmentResult.data || [];

  renderDashboard();
}

async function saveStudent(event) {
  event.preventDefault();

  const button = document.querySelector('#saveBtn');
  button.disabled = true;

  const courseId = document.querySelector('#courseId').value;
  const selectedCourse = courseId ? getCourse(courseId) : null;

  const yearInput = document.querySelector('#yearLevel').value.trim();
  const yearLevel = yearInput === '' ? null : Number(yearInput);

  if (
    yearLevel !== null &&
    (!Number.isInteger(yearLevel) || yearLevel < 1 || yearLevel > 32767)
  ) {
    showMessage('Year level must be between 1 and 32767.', 'error');
    button.disabled = false;
    return;
  }

  const record = {
    student_no: document.querySelector('#studentNo').value.trim() || null,
    email: document.querySelector('#studentEmail').value.trim() || null,
    first_name: document.querySelector('#firstName').value.trim() || null,
    last_name: document.querySelector('#lastName').value.trim() || null,
    year_level: yearLevel,
    course: selectedCourse?.course_name || null,
    course_code: selectedCourse ? Number(selectedCourse.course_id) : null
  };

  let result;

  if (editingId !== null) {
    result = await supabase
      .from('students')
      .update(record)
      .eq('id', editingId);
  } else {
    result = await supabase
      .from('students')
      .insert([record]);
  }

  button.disabled = false;

  if (result.error) {
    showMessage(result.error.message, 'error');
    return;
  }

  resetForm();
  await loadData();
  showMessage(
    editingId === null ? 'Student added successfully.' : 'Student updated successfully.',
    'success'
  );
}

function editStudent(id) {
  const student = students.find(item => String(item.id) === String(id));
  if (!student) return;

  editingId = student.id;

  document.querySelector('#studentNo').value = student.student_no || '';
  document.querySelector('#studentEmail').value = student.email || '';
  document.querySelector('#firstName').value = student.first_name || '';
  document.querySelector('#lastName').value = student.last_name || '';
  document.querySelector('#yearLevel').value = student.year_level ?? '';
  document.querySelector('#courseId').value = student.course_code ?? '';

  document.querySelector('#formTitle').textContent = 'Edit Student';
  document.querySelector('#saveBtn').textContent = 'Update Student';
  document.querySelector('#cancelBtn').classList.remove('hidden');

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetForm() {
  editingId = null;

  const form = document.querySelector('#studentForm');
  if (!form) return;

  form.reset();

  document.querySelector('#formTitle').textContent = 'Add Student';
  document.querySelector('#saveBtn').textContent = 'Add Student';
  document.querySelector('#cancelBtn').classList.add('hidden');
}

async function deleteStudent(id) {
  const student = students.find(item => String(item.id) === String(id));
  if (!student) return;

  if (!confirm(`Delete student ${student.first_name || ''} ${student.last_name || ''}?`)) {
    return;
  }

  const { error } = await supabase
    .from('students')
    .delete()
    .eq('id', id);

  if (error) {
    showMessage(error.message, 'error');
    return;
  }

  await loadData();
  showMessage('Student deleted successfully.', 'success');
}

async function refreshDashboard() {
  currentUser = (await supabase.auth.getUser()).data.user;

  if (!currentUser) {
    currentUser = null;
    students = [];
    courses = [];
    departments = [];
    renderLogin();
    return;
  }

  try {
    await loadData();
  } catch (error) {
    renderDashboard();
    showMessage(error.message, 'error');
  }
}

supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT') {
    currentUser = null;
    students = [];
    courses = [];
    departments = [];
    editingId = null;
    renderLogin();
  } else if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
    currentUser = session?.user || null;
    if (currentUser) {
      void refreshDashboard();
    } else {
      renderLogin();
    }
  }
});