const Joi = require("joi");

const phonePattern = /^\+?[1-9]\d{6,14}$/;

const initiateCallSchema = Joi.object({
	leadNumber: Joi.string()
		.pattern(phonePattern)
		.required()
		.messages({
			"string.pattern.base": "leadNumber must be a valid phone number (E.164 format)",
		}),
	vapiPhoneNumberId: Joi.string()
		.regex(/^[0-9a-fA-F]{24}$/)
		.required()
		.messages({
			"string.pattern.base": "vapiPhoneNumberId must be a valid ObjectId",
		}),
	agentNumber: Joi.string()
		.pattern(phonePattern)
		.optional()
		.messages({
			"string.pattern.base": "agentNumber must be a valid phone number (E.164 format)",
		}),
	leadId: Joi.string()
		.regex(/^[0-9a-fA-F]{24}$/)
		.optional(),
	contactId: Joi.string()
		.regex(/^[0-9a-fA-F]{24}$/)
		.optional(),
});

const cancelCallSchema = Joi.object({
	callLogId: Joi.string()
		.regex(/^[0-9a-fA-F]{24}$/)
		.required()
		.messages({
			"string.pattern.base": "callLogId must be a valid ObjectId",
		}),
});

const updateSettingsSchema = Joi.object({
	clickToCallNumber: Joi.string()
		.pattern(phonePattern)
		.required()
		.messages({
			"string.pattern.base": "clickToCallNumber must be a valid phone number",
		}),
});

module.exports = {
	initiateCallSchema,
	cancelCallSchema,
	updateSettingsSchema,
};
