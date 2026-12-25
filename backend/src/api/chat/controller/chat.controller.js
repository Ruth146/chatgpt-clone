
import {
  createConversationService,
  getRecentConversationRows,
} from "../chat.services.js";

export async function createConversationController(req, res, next) {
  try {
    let { question } = req.body;

    let result = await createConversationService(question);

    res.status(201).json({
      success: true,
      message: "Conversation posted successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getConversationController(req, res, next) {
  try {
    let result = await getRecentConversationRows(100);

    res.status(200).json({
      success: true,
      message: "Conversation fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
