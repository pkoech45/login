const MOCKAPI_URL =
    process.env.MOCKAPI_URL ||
    "https://6a7ae4d98c69b3eb4a17a33f.mockapi.io/login";


export default async function handler(req, res) {

    if (req.method !== "GET") {

        return res.status(405).json({

            error:
                "Method not allowed"

        });

    }


    const requestId =
        String(
            req.query?.requestId || ""
        ).trim();


    if (!requestId) {

        return res.status(400).json({

            error:
                "Request ID is required."

        });

    }


    try {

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


        return res.status(200).json({

            requestId:
                requestId,

            status:
                record.status ||
                "pending"

        });


    } catch (error) {

        console.error(
            "Status error:",
            error
        );


        return res.status(500).json({

            error:
                "Unable to check request status."

        });

    }

}