const http = require('http');

// Helper function to make HTTP requests
function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        try {
          const parsed = JSON.parse(responseData);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: responseData });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

async function testAPI() {
  console.log('🧪 Testing Task Management API\n');

  try {
    // Test 1: Login as Owner
    console.log('1️⃣  Testing login as Owner...');
    const ownerLogin = await makeRequest('POST', '/api/auth/login', {
      email: 'owner@acme.com',
      password: 'password123',
    });
    console.log(`   Status: ${ownerLogin.status}`);
    if (ownerLogin.status === 201) {
      console.log(`   ✅ Success! Token received`);
      console.log(`   User: ${ownerLogin.data.user.firstName} ${ownerLogin.data.user.lastName}`);
      console.log(`   Roles: ${ownerLogin.data.user.roles.join(', ')}\n`);
    } else {
      console.log(`   ❌ Failed:`, ownerLogin.data, '\n');
      return;
    }
    const ownerToken = ownerLogin.data.access_token;

    // Test 2: Login as Admin
    console.log('2️⃣  Testing login as Admin...');
    const adminLogin = await makeRequest('POST', '/api/auth/login', {
      email: 'admin@acme.com',
      password: 'password123',
    });
    console.log(`   Status: ${adminLogin.status}`);
    if (adminLogin.status === 201) {
      console.log(`   ✅ Success! Token received`);
      console.log(`   User: ${adminLogin.data.user.firstName} ${adminLogin.data.user.lastName}`);
      console.log(`   Roles: ${adminLogin.data.user.roles.join(', ')}\n`);
    } else {
      console.log(`   ❌ Failed:`, adminLogin.data, '\n');
    }
    const adminToken = adminLogin.data.access_token;

    // Test 3: Login as Viewer
    console.log('3️⃣  Testing login as Viewer...');
    const viewerLogin = await makeRequest('POST', '/api/auth/login', {
      email: 'viewer@acme.com',
      password: 'password123',
    });
    console.log(`   Status: ${viewerLogin.status}`);
    if (viewerLogin.status === 201) {
      console.log(`   ✅ Success! Token received`);
      console.log(`   User: ${viewerLogin.data.user.firstName} ${viewerLogin.data.user.lastName}`);
      console.log(`   Roles: ${viewerLogin.data.user.roles.join(', ')}\n`);
    } else {
      console.log(`   ❌ Failed:`, viewerLogin.data, '\n');
    }
    const viewerToken = viewerLogin.data.access_token;

    // Test 4: Get tasks as Owner (should see all tasks)
    console.log('4️⃣  Testing GET /api/tasks as Owner...');
    const ownerTasksReq = http.request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/tasks',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${ownerToken}`,
      },
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        console.log(`   Status: ${res.statusCode}`);
        if (res.statusCode === 200) {
          const tasks = JSON.parse(data);
          console.log(`   ✅ Success! Found ${tasks.length} tasks`);
          tasks.forEach((task, i) => {
            console.log(`      ${i + 1}. ${task.title} (${task.status})`);
          });
          console.log();
        } else {
          console.log(`   ❌ Failed:`, data, '\n');
        }
      });
    });
    ownerTasksReq.end();

    // Wait a bit for the async request
    await new Promise(resolve => setTimeout(resolve, 500));

    // Test 5: Create a task as Admin
    console.log('5️⃣  Testing POST /api/tasks as Admin...');
    const createTaskReq = http.request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/tasks',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        console.log(`   Status: ${res.statusCode}`);
        if (res.statusCode === 201) {
          const task = JSON.parse(data);
          console.log(`   ✅ Success! Created task: ${task.title}\n`);
        } else {
          console.log(`   ❌ Failed:`, data, '\n');
        }
      });
    });
    createTaskReq.write(JSON.stringify({
      title: 'Test Task from API Test',
      description: 'This task was created by the test script',
      status: 'todo',
      organizationId: adminLogin.data.user.organizationId,
    }));
    createTaskReq.end();

    // Wait a bit for the async request
    await new Promise(resolve => setTimeout(resolve, 500));

    // Test 6: Try to create a task as Viewer (should fail)
    console.log('6️⃣  Testing POST /api/tasks as Viewer (should fail)...');
    const viewerCreateReq = http.request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/tasks',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${viewerToken}`,
        'Content-Type': 'application/json',
      },
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        console.log(`   Status: ${res.statusCode}`);
        if (res.statusCode === 403 || res.statusCode === 401) {
          console.log(`   ✅ Correctly denied! Viewer cannot create tasks\n`);
        } else {
          console.log(`   ❌ Unexpected result:`, data, '\n');
        }
      });
    });
    viewerCreateReq.write(JSON.stringify({
      title: 'This should fail',
      description: 'Viewer should not be able to create tasks',
      status: 'todo',
      organizationId: viewerLogin.data.user.organizationId,
    }));
    viewerCreateReq.end();

    // Wait for final request
    await new Promise(resolve => setTimeout(resolve, 500));

    console.log('\n✅ API Testing Complete!');

  } catch (error) {
    console.error('❌ Error during testing:', error.message);
  }
}

// Run the tests
testAPI();
