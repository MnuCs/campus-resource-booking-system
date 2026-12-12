const fs = require('fs');
const path = require('path');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const pool = require('../src/config/db');

jest.mock('../src/utils/sendEmail', () => jest.fn().mockResolvedValue());

const app = require('../server');
const uploadDir = path.join(__dirname, '../uploads');
let uploadFilesBeforeTest;
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/rmsAAAAASUVORK5CYII=',
  'base64'
);
const tokenFor = (username, role) => jwt.sign({ username, role }, process.env.JWT_SECRET, { algorithm: 'HS256' });
const auth = (username = 'admin01', role = 'Admin') => ({ Authorization: `Bearer ${tokenFor(username, role)}` });
const form = (httpRequest, resource = {}) => {
  const fields = {
    resource_name: 'Test Resource',
    resource_type: 'equipments',
    resource_description: 'Resource for API tests',
    resource_location: 'Block A',
    resource_capacity: '10',
    ...resource,
  };
  for (const [key, value] of Object.entries(fields)) httpRequest.field(key, String(value));
  return httpRequest;
};
const waitForFileState = async (relativePath, shouldExist) => {
  const fullPath = path.join(__dirname, '..', relativePath);
  for (let attempt = 0; attempt < 20; attempt++) {
    if (fs.existsSync(fullPath) === shouldExist) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  expect(fs.existsSync(fullPath)).toBe(shouldExist);
};
const createResource = async (withImage = false) => {
  const req = form(request(app).post('/api/resources').set(auth()));
  if (withImage) req.attach('photo', png, { filename: 'pixel.png', contentType: 'image/png' });
  return await req;
};

beforeEach(() => {
  uploadFilesBeforeTest = new Set(fs.readdirSync(uploadDir));
});
afterEach(() => {
  for (const name of fs.readdirSync(uploadDir)) {
    if (!uploadFilesBeforeTest.has(name)) fs.unlinkSync(path.join(uploadDir, name));
  }
});
beforeAll(async () => {
  await pool.query('TRUNCATE notifications, bookings, password_resets, resources, users RESTART IDENTITY CASCADE');
  await pool.query(
    `INSERT INTO users (username, email, full_name, user_role, password_hash) VALUES
     ('admin01', 'admin01@mnu.ac.ke', 'Admin One', 'Admin', 'x'),
     ('student01', 'student01@mnu.ac.ke', 'Student One', 'User', 'x')`
  );
});
afterAll(async () => {
  await pool.query('TRUNCATE notifications, bookings, password_resets, resources, users RESTART IDENTITY CASCADE');
  await pool.end();
});

describe('resource creation and validation', () => {
  test('creates a resource with an image and with no image', async () => {
    const withImage = await createResource(true);
    expect(withImage.status).toBe(201);
    expect(withImage.body.resource_type).toBe('equipments');
    expect(withImage.body.resource_image).toMatch(/^uploads[\\/]/);
    expect(fs.existsSync(path.join(__dirname, '..', withImage.body.resource_image))).toBe(true);

    const withoutImage = await createResource();
    expect(withoutImage.status).toBe(201);
    expect(withoutImage.body.resource_image).toBeNull();
  });

  test('rejects a non-canonical resource type', async () => {
    const response = await createResourceWithFields({ resource_type: 'equipment' });
    expect(response.status).toBe(400);
  });

  test('rejects a non-image upload by MIME type and by content', async () => {
    const filesBeforeRequests = new Set(fs.readdirSync(uploadDir));
    const badMime = form(request(app).post('/api/resources').set(auth()))
      .attach('photo', Buffer.from('not an image'), { filename: 'bad.txt', contentType: 'text/plain' });
    expect((await badMime).status).toBe(400);

    const badContent = form(request(app).post('/api/resources').set(auth()))
      .attach('photo', Buffer.from('not a PNG'), { filename: 'bad.png', contentType: 'image/png' });
    expect((await badContent).status).toBe(400);
    const newFiles = fs.readdirSync(uploadDir).filter((name) => !filesBeforeRequests.has(name));
    expect(newFiles).toEqual([]);
  });
});

describe('resource updates and deletion', () => {
  test('supports partial and full updates and deletes the replaced image', async () => {
    const created = await createResource(true);
    const oldImage = created.body.resource_image;
    const partial = await request(app).put(`/api/resources/${created.body.id_no}`)
      .set(auth()).field('resource_location', 'Block B');
    expect(partial.status).toBe(200);
    expect(partial.body.resource_location).toBe('Block B');
    expect(partial.body.resource_capacity).toBe(10);
    expect(partial.body.resource_image).toBe(oldImage);

    const full = form(request(app).put(`/api/resources/${created.body.id_no}`).set(auth()), {
      resource_name: 'Updated Resource',
      resource_type: 'room',
      resource_description: 'Updated resource description',
      resource_location: 'Block C',
      resource_capacity: '20',
      resource_status: 'Available',
    }).attach('photo', png, { filename: 'replacement.png', contentType: 'image/png' });
    const updated = await full;
    expect(updated.status).toBe(200);
    expect(updated.body.resource_name).toBe('Updated Resource');
    expect(updated.body.resource_capacity).toBe(20);
    expect(updated.body.resource_image).not.toBe(oldImage);
    await waitForFileState(oldImage, false);
  });

  test('deletes the uploaded image when deleting a resource', async () => {
    const created = await createResource(true);
    const image = created.body.resource_image;
    const response = await request(app).delete(`/api/resources/${created.body.id_no}`).set(auth());
    expect(response.status).toBe(200);
    await waitForFileState(image, false);
  });

  test('denies non-admin resource creation', async () => {
    const response = await form(request(app).post('/api/resources').set(auth('student01', 'User')));
    expect(response.status).toBe(403);
  });
});

async function createResourceWithFields(fields) {
  return form(request(app).post('/api/resources').set(auth()), fields);
}
