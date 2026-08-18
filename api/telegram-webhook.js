const MOCKAPI_URL =
    process.env.MOCKAPI_URL ||
    "https://6a7ae4d98c69b3eb4a17a33f.mockapi.io/login";


export default async function handler(req, res) {

    if (req.method !== "POST") {

        return res.status(405).json({

            error:
                "Method not allowed"

        });

    }


    try {

        const callbackQuery =
            req.body?.callback_query;


        /*
         * Ignore ordinary Telegram updates.
         */

        if (!callbackQuery) {

            return res.status(200).json({

                ok: true

            });

        }


        const callbackData =
            String(
                callbackQuery.data || ""
            );


        const parts =
            callbackData.split(":");


        const action =
            parts[0];

        const requestId =
            parts[1];


        if (
            !["approve", "reject"]
                .includes(action) ||
            !requestId
        ) {

            return res.status(200).json({

                ok: true

            });

        }


        /*
         * Find request in MockAPI.
         */

        const response =
            await fetch(MOCKAPI_URL);


        if (!response.ok) {

            throw new Error(
                "Unable to read MockAPI."
            );

        }


        const records =
            await response.json();


        const record =
            records.find(
                item =>
                    String(
                        item.requestId
                    ) === requestId
            );


        if (!record) {

            return res.status(404).json({

                error:
                    "Request not found."

            });

        }


        /*
         * Determine administrator decision.
         */

        const status =
            action === "approve"
                ? "approved"
                : "rejected";


        /*
         * Update MockAPI.
         */

        const updateResponse =
            await fetch(
                `${MOCKAPI_URL}/${record.id}`,
                {

                    method: "PUT",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body: JSON.stringify({

                        status: status

                    })

                }
            );


        if (!updateResponse.ok) {

            throw new Error(
                "Unable to update MockAPI."
            );

        }


        /*
         * Telegram API.
         */

        const botToken =
            process.env.TELEGRAM_BOT_TOKEN;


        if (!botToken) {

            throw new Error(
                "TELEGRAM_BOT_TOKEN is missing."
            );

        }


        const telegramApi =
            `https://api.telegram.org/bot${botToken}`;


        /*
         * Answer Telegram button click.
         */

        await fetch(
            `${telegramApi}/answerCallbackQuery`,
            {

                method: "POST",

                headers: {

                    "Content-Type":
                        "application/json"

                },

                body: JSON.stringify({

                    callback_query_id:
                        callbackQuery.id,

                    text:
                        status === "approved"
                            ? "Login approved."
                            : "Login rejected."

                })

            }
        );


        /*
         * Replace the original Telegram
         * message with the final decision.
         */

        const chatId =
            callbackQuery.message?.chat?.id;

        const messageId =
            callbackQuery.message?.message_id;


        if (chatId && messageId) {

            await fetch(
                `${telegramApi}/editMessageText`,
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body: JSON.stringify({

                        chat_id:
                            chatId,

                        message_id:
                            messageId,

                        text:
`🔔 LOGIN REQUEST

Request ID: ${requestId}

Decision: ${
    status === "approved"
        ? "✅ APPROVED"
        : "❌ REJECTED"
}`

                    })

                }
            );

        }


        return res.status(200).json({

            ok: true,

            status:
                status

        });


    } catch (error) {

        console.error(
            "Telegram webhook error:",
            error
        );


        return res.status(500).json({

            error:
                "Webhook processing failed."

        });

    }

}