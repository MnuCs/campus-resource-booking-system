const multer = require('multer'); //handles file uploads
const path = require('path'); //builds file paths
const fs = require('fs'); //handles file system operations
const crypto = require('crypto'); //generates random bytes for file names

const uploadDir = path.join(__dirname, '../../uploads'); //backend/uploads directory
fs.mkdirSync(uploadDir, { recursive: true }); //creates the uploads directory if it doesn't exist

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir); //sets the destination for uploaded files
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase(); //gets the file extension
    cb(null, crypto.randomBytes(16).toString('hex') + ext); //generates a random file name with the original extension
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype); //allowed file types
  cb(allowedTypes ? null : new Error('Invalid file type. Only JPEG, PNG, and WEBP are allowed.'), allowedTypes); //checks if the file type is allowed
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } //sets the maximum file size to 5MB
});

function uploadPhoto(req, res, next) {
  upload.single('photo')(req, res, function (err) {
    if (err) return res.status(400).json({ message: err.message }); //handles errors during file upload
    next(); //continue to the controller if no errors
  });
}

module.exports = uploadPhoto; //exports the uploadPhoto middleware