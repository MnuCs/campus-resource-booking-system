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
function looksLikeImage(filePath) {
  const fd = fs.openSync(filePath, 'r');
  const buf = Buffer.alloc(12);
  fs.readSync(fd, buf, 0, 12, 0);
  fs.closeSync(fd);
  const jpg = buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF;
  const png = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]));
  const webp = buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  return jpg || png || webp;
}

function uploadPhoto(req, res, next) {
  upload.single('photo')(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message }); 
    if (req.file && !looksLikeImage(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkErr) {
        console.error('Failed to delete rejected upload:', unlinkErr);
      }
      return res.status(400).json({ message: 'Uploaded file is not a valid image.' });
    }
    next(); //continue to the controller if no errors
  });
}

module.exports = uploadPhoto; //exports the uploadPhoto middleware