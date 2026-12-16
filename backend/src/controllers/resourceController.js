const fs = require('fs');
const path = require('path');
const pool = require('../config/db'); //database connection

const TYPES =  ['room', 'sports', 'equipments', 'vehicle'];
const STATUSES = ['Available', 'Unavailable', 'Reserved', 'Under Maintenance'];

function removeFile(imagePath) {
  if (!imagePath) return; //if no image path is provided, do nothing
  const full = path.join(__dirname, '../../', imagePath);
  fs.unlink(full, () => {}); //delete the file, ignore errors (fire and forget)
}
function parseSpecs(value, fallback) {
  if (value === undefined) return fallback;
  if (typeof value === 'object') return value;
  try{ return JSON.parse(value); } catch { return null; }
}

function validate(r) {
  if (!r.resource_name || r.resource_name.length > 40) return 'Resource name is required and must be less than 40 characters.';
  if (!TYPES.includes(r.resource_type)) return `Resource type is required and must be one of: ${TYPES.join(', ')}`;
  if (!r.resource_description || r.resource_description.length > 255) return 'Resource description is required and must be less than 255 characters.';
  if (!r.resource_location || r.resource_location.length > 50) return 'Resource location is required and must be less than 50 characters.';
  if (!Number.isInteger(r.resource_capacity) || r.resource_capacity <= 0 ) return 'Resource capacity is required and must be a positive integer.';
  if (!STATUSES.includes(r.resource_status)) return `Resource status is required and must be one of: ${STATUSES.join(', ')}`;
  if (r.vehicle_type && r.vehicle_type.length > 20) return 'Vehicle type must be less than 20 characters.';
  if (r.specs === null || typeof r.specs !== 'object') return 'Specs must be a valid JSON object.';
  return null; //no validation errors
}

//GET /api/resources?type=room&status=Available

exports.getAll = async (req, res) => {
  try {
    const { type, status } = req.query; //optional query parameters for filtering
    const conditions = [];
    const values = [];
    if (type) { values.push(type); conditions.push(`resource_type = $${values.length}`); }
    if (status) { values.push(status); conditions.push(`resource_status = $${values.length}`); }
    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const result = await pool.query(`SELECT * FROM resources ${where} ORDER BY id_no`, values);
    res.json(result.rows); //return the list of resources
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' }); //handle database errors
  }
};

//GET /api/resources/:id
exports.getOne = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ message: 'Invalid resource ID' }); //validate the ID
    const result = await pool.query('SELECT * FROM resources WHERE id_no = $1', [id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Resource not found' }); //handle resource not found
    res.json(result.rows[0]); //return the resource
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' }); //handle database errors
  }
};

// POST /api/resources (admin only)

exports.create = async (req, res) => {
  const image = req.file ? `uploads/${req.file.filename}` : null; //get the uploaded image path if available
  try {
    const b = req.body;
    const resource = {
      resource_name: b.resource_name?.trim(),
      resource_type: b.resource_type,
      resource_description: b.resource_description?.trim(),
      resource_location: b.resource_location?.trim(),
      resource_capacity: Number(b.resource_capacity),
      resource_status: b.resource_status || 'Available', //default status
      vehicle_type: b.vehicle_type?.trim() || null,
      specs: parseSpecs(b.specs, {}) //parse specs JSON or use empty object
    };
    const error = validate(resource);
    if (error) { removeFile(image); return res.status(400).json({ message: error }); } //validate input
    const result = await pool.query(
      `INSERT INTO resources
      (resource_name, resource_type, resource_description, resource_location, resource_capacity, resource_status, resource_image, vehicle_type, specs) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`
    , [
      resource.resource_name,
      resource.resource_type,
      resource.resource_description,
      resource.resource_location,
      resource.resource_capacity,
      resource.resource_status,
      image,
      resource.vehicle_type,
      JSON.stringify(resource.specs)
    ]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    removeFile(image);
    console.error(err);
    res.status(500).json({ message: 'Internal server error' }); //handle database errors
  }
};

//PUT /api/resources/:id (admin only)
exports.update = async (req, res) => {
  const newImage = req.file ? `uploads/${req.file.filename}` : null; //get the new uploaded image path if available
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) { removeFile(newImage); return res.status(400).json({ message: 'Invalid resource ID' }); 
  } //validate the ID
  const existing = await pool.query('SELECT * FROM resources WHERE id_no = $1', [id]);
  if (existing.rows.length === 0) { removeFile(newImage);
    return res.status(404).json({ message: 'Resource not found' });
  }
  const old = existing.rows[0];
  const b = req.body;
  const resource = {
    resource_name: b.resource_name !== undefined ? b.resource_name.trim() : old.resource_name,
    resource_type: b.resource_type ?? old.resource_type,
    resource_description: b.resource_description !== undefined ? b.resource_description.trim() : old.resource_description,
    resource_location: b.resource_location !== undefined ? b.resource_location.trim() : old.resource_location,
    resource_capacity: b.resource_capacity !== undefined ? Number(b.resource_capacity) : old.resource_capacity,
    resource_status: b.resource_status ?? old.resource_status,
    vehicle_type: b.vehicle_type !== undefined ? (b.vehicle_type.trim() || null) : old.vehicle_type,
    specs: parseSpecs(b.specs, old.specs) //parse specs JSON or use existing specs
  };
  const error = validate(resource);
  if (error) { removeFile(newImage); return res.status(400).json({ message: error }); } //validate input
  const result = await pool.query(
    `UPDATE resources SET
      resource_name = $1,
      resource_type = $2,
      resource_description = $3,
      resource_location = $4,
      resource_capacity = $5,
      resource_status = $6,
      resource_image = $7,
      vehicle_type = $8,
      specs = $9
    WHERE id_no = $10
    RETURNING *`
  , [
    resource.resource_name,
    resource.resource_type,
    resource.resource_description,
    resource.resource_location,
    resource.resource_capacity,
    resource.resource_status,
    newImage || old.resource_image,
    resource.vehicle_type,
    JSON.stringify(resource.specs),
    id
  ]);
  if (newImage) removeFile(old.resource_image); //delete old image if a new one was uploaded
  res.json(result.rows[0]);
} catch (err) {
  removeFile(newImage);
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
}
};

//DELETE /api/resources/:id (admin only)
exports.remove = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ message: 'Invalid resource ID' }); //validate the ID
    const result = await pool.query(
      'DELETE FROM resources WHERE id_no = $1 RETURNING resource_image', [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Resource not found' }); //handle resource not found
    removeFile(result.rows[0].resource_image); //delete the associated image file
    res.json({ message: 'Resource deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};