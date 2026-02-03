import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createPetition,
  getPetitions,
  getPetitionById,
  signPetition,
  getSignedPetitions
} from '../controllers/petitionController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();



const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename(req, file, cb) {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({
  storage,
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png|webp/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb('Error: Images Only!');
    }
  }
});

router.route('/')
  .get(getPetitions)
  .post(protect, upload.single('image'), createPetition);

router.get('/signed', protect, getSignedPetitions);
router.get('/:id', getPetitionById);
router.post('/:id/sign', protect, signPetition);

export default router;
