import mongoose from "mongoose";
import Response from "./response.model.js";
import Poll from "../poll/poll.model.js";
import ApiError from "../../common/utils/api-error.js";
import { emitToPoll } from "../../realtime/socket-hub.js";

// If poll has been expired
function isPollExpired(poll) {
  return poll.expires_at && new Date() > poll.expires_at;
}

/**
 * poll is the complete poll
 * answer is that user sent [{question_id, option_id}...]
 */
function validateAnswersAgainstPoll(poll, answers) {
  const answerList = Array.isArray(answers) ? answers : [];

  /**
   * Map object holds key-value pairs & remember the original insertion order of keys
   * In Map both key & value can be of any data type of JS (primitive or non-primitive)
   * A key in the Map may only occur once and unique in Map's collection
   * can iterated by key-value pairs using for...of loop & returns a [key, value] for each iteration
   * Iteration happens in insertion order
   * If key is given an object, Map identify it by its reference not content
   */
  const answeredByQuestion = new Map();

  // Is this poll right send by user?
  for (const a of answerList) {
    const qid = String(a.question_id);

    // poll.questions is a mongoose document array
    // It's .id() method finds embeded document by its _id
    const question = poll.questions.id(qid);
    if (!question) {
      throw ApiError.badRequest("Invalid question in response");
    }

    // Here, search is poll's question's options
    const option = question.options.id(String(a.option_id));
    if (!option) {
      throw ApiError.badRequest("Invalid option in response");
    }

    // If qid exists, answer of this ques has been come already
    if (answeredByQuestion.has(qid)) {
      throw ApiError.badRequest("Only one answer per question is allowed");
    }
    answeredByQuestion.set(qid, true);
  }

  // loop for did any required ques get left out?
  for (const q of poll.questions) {
    if (q.is_required && !answeredByQuestion.has(String(q._id))) {
      throw ApiError.badRequest("Answer every required question");
    }
  }

  if (answerList.length < 1) {
    throw ApiError.badRequest("Select at least one answer");
  }
}

// Response submit
const submitResponse = async (userId, pollId, answers) => {
  const poll = await Poll.findById(pollId);
  if (!poll) {
    throw ApiError.notFound("Poll not found");
  }

  if (!poll.is_published) {
    throw ApiError.badRequest("Poll is not published yet");
  }
  if (poll.results_published) {
    throw ApiError.badRequest(
      "This poll is closed — final results have been published",
    );
  }
  if (isPollExpired(poll)) {
    throw ApiError.badRequest("Poll has expired");
  }

  if (!userId && !poll.allow_anonymous) {
    throw ApiError.unauthorized("Authentication required for this poll");
  }

  // call validateAnswerAgainsPoll
  validateAnswersAgainstPoll(poll, answers);

  // data of response model
  const doc = {
    poll_id: pollId,
    answers,
  };
  if (userId) {
    doc.user_id = userId;
  }

  try {
    const created = await Response.create(doc);
    emitToPoll(pollId, "poll:responses", { pollId: String(pollId) });
    return created;
  } catch (err) {
    if (err && err.code === 11000) {
      throw ApiError.conflict(
        "You have already submitted a response to this poll",
      );
    }
    throw err;
  }
};

/**
 * This tells how many votes each option received in the poll
 *
 */
const getPollResults = async (pollId, viewerUserId = null) => {
  if (!mongoose.Types.ObjectId.isValid(pollId)) {
    throw ApiError.notFound("Poll not found");
  }

  // find poll by pollId
  const poll = await Poll.findById(pollId);
  if (!poll) {
    throw ApiError.notFound("Poll not found");
  }

  const ownerId = poll.user_id;
  const viewerStr = viewerUserId != null ? String(viewerUserId) : null;
  const isOwner = viewerStr && ownerId && String(ownerId) === viewerStr;

  if (!isOwner && !poll.results_published) {
    throw ApiError.forbidden("Results are not published yet");
  }
  // pollId is converted in ObjectId
  const pollOid = new mongoose.Types.ObjectId(pollId);

  // How many people vote the poll
  // one person = 1 response, regardless of how many questions they have answered
  const totalResponses = await Response.countDocuments({ poll_id: pollOid });

  /**
   * Aggregation is like and assembely line
   * where the output of each stage
   * becomes the input for the next
   *
   * For example:
   * create a poll in which there are 2 questions
   * Q1(o1, o2) & Q2(o3, o4) and three person have voted
   * R1: { Q1-> o1, Q2 -> o3 }
   * R2: { Q1 -> o2 }
   * R3: { Q1 -> o1, Q2 -> o4}
   * 
   * [
  { _id: Q1, options: [ {option_id: o1, count: 2}, {option_id: o2, count: 1} ] },
  { _id: Q2, options: [ {option_id: o3, count: 1}, {option_id: o4, count: 1} ] }
  ]
   */
  const byQuestion = await Response.aggregate([
    // Keep only responses of poll (R1, R2, R3)
    // {} it's a stage in aggregate array[]
    { $match: { poll_id: pollOid } },

    /**
     *  unwind/break the answers array
     * each item of array becomes a new document
     * As: There are two answers in R1, create 2 documents of it
     *
     */
    { $unwind: "$answers" },
    {
      // group the documents at a key
      // in this kye is (question_id, option_id)
      // on every match add 1 in count
      // _id = question_id, option_id
      // $ means fetch value of the given field
      // Output of 1st group is a flatlist
      // $group it's stage name

      $group: {
        _id: {
          question_id: "$answers.question_id",
          option_id: "$answers.option_id",
        },
        count: { $sum: 1 },
      },
    },
    {
      // Group the incoming rows based on a key
      // There are two things inside it
      // what is the key and what want to build
      $group: {
        // On which basis rows will group, it's done by group's key
        _id: "$_id.question_id",
        //_id: new key of group, & $_id.question_id: _id plain object's id inside the coming rows & there is question_id is present inside it
        options: {
          // options field will create inside new document
          $push: {
            // convert this field(options) into array and add item at the end
            option_id: "$_id.option_id",
            count: "$count",
          },
        },
      },
    },
  ]);

  const requiredCount = poll.questions.filter((q) => q.is_required).length;
  const optionalCount = poll.questions.length - requiredCount;

  return {
    total_responses: totalResponses,
    participation: {
      question_count: poll.questions.length,
      required_question_count: requiredCount,
      optional_question_count: optionalCount,
      allow_anonymous: poll.allow_anonymous,
      is_closed: Boolean(poll.results_published),
      expired: isPollExpired(poll),
    },
    by_question: byQuestion,
  };
};

export { submitResponse, getPollResults };
