import crypto from "crypto";

const MOCKAPI_URL =
    process.env.MOCKAPI_URL ||
    "https://6a7ae4d98c69b3eb4a17a33f.mockapi.io/login";

function generateRequestId() {
    return crypto.randomInt(1000, 10000).toString();
}

function maskPhone(phone) {
    const digits = String(phone).replace(/\D/g, "");

    if (digits.length <= 4) {
        return "****";
    }

    return (
        digits.slice(0, 2) +
        "******" +
        digits.slice(-2)
    );
}

export default async function handler(req, res) {

    if (req.method !== "POST") {
        return res.status(405).json({
            error: "Method not allowed"
        });
    }

    try {

        const phone =
            String(req.body?.phone || "").trim();

        if (!phone) {
            return res.status(400).json({
                error: "Mobile number is required."
            });
        }

        const requestId =
            generateRequestId();

        const record = {
            requestId: requestId,
            phoneMasked: maskPhone(phone),
            status: "pending",
            createdAt: new Date().toISOString()
        };


        /*
         * Save the non-sensitive request
         * to MockAPI.
         */

        const mockResponse =
            await fetch(MOCKAPI_URL, {

                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify(record)

            });


        if (!mockResponse.ok) {

            throw new Error(
                "MockAPI request failed."
            );

        }


        /*
         * Telegram credentials come from
         * Vercel Environment Variables.
         */

        const botToken =
            process.env.TELEGRAM_BOT_TOKEN;

        const chatId =
            process.env.TELEGRAM_CHAT_ID;


        if (!botToken || !chatId) {

            throw new Error(
                "Telegram environment variables are not configured."
            );

        }


        /*
         * Telegram message contains ONLY
         * non-sensitive information.
         */

        const telegramMessage =
`🔔 LOGIN REQUEST

Request ID: ${requestId}
Mobile: ${record.phoneMasked}

The client has attempted to log in.

Status: ⏳ PENDING`;


        const telegramResponse =
            await fetch(
                `https://api.telegram.org/bot${botToken}/sendMessage`,
                {

                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({

                        chat_id: chatId,

                        text:
                            telegramMessage,

                        reply_markup: {

                            inline_keyboard: [

                                [

                                    {
                                        text:
                                            "✅ APPROVE",

                                        callback_data:
                                            `approve:${requestId}`
                                    },

                                    {
                                        text:
                                            "❌ REJECT",

                                        callback_data:
                                            `reject:${requestId}`
                                    }

                                ]

                            ]

                        }

                    })

                }
            );


        if (!telegramResponse.ok) {

            throw new Error(
                "Telegram notification failed."
            );

        }


        return res.status(200).json({

            requestId: requestId,

            status: "pending"

        });


    } catch (error) {

        console.error(
            "Login request error:",
            error
        );

        return res.status(500).json({

            error:
                "Unable to create login request."

        });

    }

}