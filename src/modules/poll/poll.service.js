import mongoose from "mongoose";
import Poll from "./poll.model.js";
import ApiError from "../../common/utils/api-error.js";
import { emitToPoll } from "../../realtime/socket-hub.js";

//Poll created
const createPoll = async (userId, pollData) => {
  const poll = await Poll.create({
    ...pollData,
    user_id: userId, // user id = USER123 saves as user_id in the document
  });
  return poll;
};

//List poll by Id

/**
 * Populate is used to get complete information from a refrenced document
 * in another collection instead of getting only its ObjectId
 *
 * viewerUserId who is watching poll
 *
 *
 * find the specific poll from the Poll collection by the given id
 * Poll.findById(pollId);
   {
    _id: "POLL123",
    user_id: "USER123",
    title: "Which language do you prefer?",
    is_private: false,
    is_published: true
}

* .populate("user_id", "name email")

* there is a user_id in the poll document, fetch the document of the USER collection bt
* the id that's inside in poll document and return name, email from it.
* 
* {
    _id: "POLL123",
    user_id: {
        _id: "USER123",
        name: "Ayan",
        email: "ayan@gmail.com"
    },
    title: "Which language do you prefer?",
    is_private: false,
    is_published: true

 * before
    user_id: "USER123"

 * after
    user_id: {
    _id: "USER123",
    name: "Ayan",
    email: "ayan@gmail.com"
}   
    
}
 */
const getPollById = async (pollId, viewerUserId = null) => {
  // Validate poll ID
  if (!mongoose.Types.ObjectId.isValid(pollId)) {
    throw ApiError.notFound("Poll not found");
  }

  // fetch poll & populate user details
  const poll = await Poll.findById(pollId).populate("user_id", "name email");
  /**
   * the user_id is the field in poll schema that is passed here
   * it will refer User model
   * user_id: {
     type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
     }
   
   
   */

  //Check poll exists
  if (!poll) {
    throw ApiError.notFound("Poll not found");
  }

  // Get poll owner ID
  const ownerId = poll.user_id?._id ?? poll.user_id;

  // Get viewer ID
  const viewerStr = viewerUserId != null ? String(viewerUserId) : null;

  // Check ownership
  const isOwner = viewerStr && ownerId && String(ownerId) === viewerStr;

  // Check public access
  const guestMayView =
    poll.results_published || (poll.is_published && !poll.is_private);

  // Check permission
  if (!isOwner && !guestMayView) {
    throw ApiError.notFound("Poll not found");
  }

  // Return poll
  return poll;
};

/**
 * List all public & publish polls,
 * if there's need to find poll of particular user,
 * find them on the basis of ID
 */
const listPolls = async (query = {}) => {
  // {} query parameters recieved from client
  const filter = {
    is_private: false,
    is_published: true,
  };
  const uid = query.user_id;
  if (
    uid != null &&
    uid !== "" &&
    mongoose.Types.ObjectId.isValid(String(uid))
  ) {
    filter.user_id = uid;
  }

  const polls = await Poll.find(filter)
    .sort("-createdAt") // sort in descending order
    .populate("user_id", "name email");

  return polls;
};

// List polls of logged-in user
const listMyPolls = async (userId) => {
  // Check whether userId exists
  if (userId == null) {
    throw ApiError.badRequest("User ID is required");
  }

  // Declare variable validated ObjectId
  let ownerId;

  // Check whether userId is already ObjectId
  if (userId instanceof mongoose.Types.ObjectId) {
    // Already ObjectId assign directly
    ownerId = userId;
  } else {
    // Convert userId into string
    const s = String(userId);

    // validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(s)) {
      throw ApiError.badRequest("Invalid user ID");
    }

    //convert string into ObjectId
    ownerId = new mongoose.Types.ObjectId(s);
  }

  // fetch polls belonging to this user
  const polls = await Poll.find({ user_id: ownerId })
    .sort("-createdAt")
    .populate("user_id", "name email");
  return polls;
};

// Update the poll

const updatePoll = async (userId, pollId, updateData) => {
  if (!mongoose.Types.ObjectId.isValid(pollId)) {
    throw ApiError.notFound("Poll not found or you are not authorized");
  }

  const poll = await Poll.findOne({ _id: pollId, user_id: userId });
  if (!poll) {
    throw ApiError.notFound("Poll not found or you are not authorized");
  }

  Object.assign(poll, updateData);
  await poll.save();
  emitToPoll(poll._id, "poll:updated", { pollId: String(poll._id) });
  return poll;
};

// Delete poll
const deletePoll = async (userId, pollId) => {
  if (!mongoose.Types.ObjectId.isValid(pollId)) {
    throw ApiError.notFound("Poll not found or you are not authorized");
  }

  const poll = await Poll.findOneAndDelete({ _id: pollId, user_id: userId });
  if (!poll) {
    throw ApiError.notFound("Poll not found or you are not authorized");
  }
  emitToPoll(pollId, "poll:deleted", { pollId: String(pollId) });
  return poll;
};

export {
  createPoll,
  getPollById,
  listPolls,
  listMyPolls,
  updatePoll,
  deletePoll,
};
