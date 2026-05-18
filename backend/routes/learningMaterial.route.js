const express = require('express');

const {
  createLearningMaterial,
  getLearningMaterials,
  getLearningMaterialById
} = require(
  '../controllers/learningMaterial.controller.js'
);

const router = express.Router();


// CREATE LEARNING MATERIAL
router.post(
  '/',
  createLearningMaterial
);


// GET ALL LEARNING MATERIALS
router.get(
  '/',
  getLearningMaterials
);


// GET SINGLE LEARNING MATERIAL
router.get(
  '/:id',
  getLearningMaterialById
);


module.exports = router;