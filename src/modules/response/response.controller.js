import * as responseService from "./response.service.js";
import ApiResponse from "../../common/utils/api-response.js";

// Submit poll response
const submitResponse = async (req, res) => {
  const { pollId, answers } = req.body; // pollId comes in body when to do vote
  const userId = req.user ? (req.user._id ?? req.user.id) : null;

  const response = await responseService.submitResponse(
    userId,
    pollId,
    answers,
  );
  ApiResponse.created(res, "Response submitted successfully", response);
};

// Get poll result
const getResults = async (req, res) => {
  const viewerId = req.user ? (req.user._id ?? req.user.id) : null;
  const results = await responseService.getPollResults(
    req.params.pollId,
    viewerId,
  );
  ApiResponse.ok(res, "Poll results retrieved successfully", results);
};

export { submitResponse, getResults };
