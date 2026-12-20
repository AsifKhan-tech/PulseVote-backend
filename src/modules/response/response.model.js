import mongoose from "mongoose";

const answerSchema = new mongoose.Schema({
  question_id: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, "Question ID is required"], // There is no 'ref' because these IDs are of embeded questions & options in 'poll' collection not a separate collection
  },
  option_id: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, "Option ID is required"], // mongoose by default gives its _id to the sub-scheme
  },
});

const responseSchema = new mongoose.Schema(
  {
    poll_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Poll",
      required: [true, "Poll ID is required"],
    },
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false, // Nullable for anonymous responses
    },
    answers: {
      type: [answerSchema], // Shape of every answer like answerSchema
      validate: [
        (v) => v.length >= 1,
        "A response must have at least 1 answer",
      ],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // We only need createdAt for responses
  },
);

// Ensure a user can only respond once per poll (if not anonymous)
// One user, one poll, & one vote
responseSchema.index(
  { poll_id: 1, user_id: 1 }, // compound index of both fields. 1-> ascending order. Mongo treats both as 1 unite
  {
    unique: true,
    partialFilterExpression: { user_id: { $type: "objectId" } }, // index will create on the documents, those user_id is ObjectId means logged-in votes
  },
);

export default mongoose.model("Response", responseSchema);
