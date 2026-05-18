const LearningMaterial =
  require(
    '../models/learningMaterial.model.js'
  );


// CREATE LEARNING MATERIAL
const createLearningMaterial =
  async (req, res) => {
    try {

      const {
        subject,
        topic,
        content,
        difficultyLevel,
        tags
      } = req.body;

      const material =
        await LearningMaterial.create({
          subject,
          topic,
          content,
          difficultyLevel,
          tags
        });

      return res.status(201).json({
        success: true,
        material
      });

    } catch (error) {

      console.error(
        'Create material error:',
        error
      );

      return res.status(500).json({
        success: false,
        message: 'Server error'
      });
    }
  };


// GET ALL LEARNING MATERIALS
const getLearningMaterials =
  async (req, res) => {
    try {

      const {
        subject,
        difficultyLevel
      } = req.query;

      const filter = {};

      if (subject) {
        filter.subject = subject;
      }

      if (difficultyLevel) {
        filter.difficultyLevel =
          difficultyLevel;
      }

      const materials =
        await LearningMaterial.find(
          filter
        );

      return res.status(200).json({
        success: true,
        count:
          materials.length,
        data: materials
      });

    } catch (error) {

      console.error(
        'Get materials error:',
        error
      );

      return res.status(500).json({
        success: false,
        message: 'Server error'
      });
    }
  };


// GET SINGLE LEARNING MATERIAL
const getLearningMaterialById =
  async (req, res) => {
    try {

      const material =
        await LearningMaterial.findById(
          req.params.id
        );

      if (!material) {

        return res.status(404).json({
          success: false,
          message:
            'Learning material not found'
        });
      }

      return res.status(200).json({
        success: true,
        material
      });

    } catch (error) {

      console.error(
        'Get material error:',
        error
      );

      return res.status(500).json({
        success: false,
        message: 'Server error'
      });
    }
  };


module.exports = {
  createLearningMaterial,
  getLearningMaterials,
  getLearningMaterialById
};