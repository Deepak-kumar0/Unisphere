const createResourceController = (Model, populate = "") => ({
  getAll: async (_req, res) => {
    try {
      const query = Model.find().sort({ createdAt: -1 });

      if (populate) {
        query.populate(populate);
      }

      const items = await query;
      return res.json(items);
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },

  create: async (req, res) => {
    try {
      const item = await Model.create(req.body);
      return res.status(201).json(item);
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  }
});

export default createResourceController;
