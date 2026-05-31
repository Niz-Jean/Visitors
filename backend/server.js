const express = require("express");
const cors = require("cors");
const db = require("./db");
const jwt = require("jsonwebtoken");

const app = express();

app.use(cors());
app.use(express.json());

app.post("/login",(req,res)=>{

    const {email,password} = req.body;
    const sql = "SELECT * FROM users WHERE email=? AND password=?";

    db.query(sql,[email,password],(err,result)=>{

        if(err) return res.status(500).json(err);

        if(result.length > 0){

            const user = result[0];
            const token = jwt.sign(
                {
                    id:user.id,
                    email:user.email
                },
                "secretkey",
                {
                    expiresIn:"1d"
                }
            );

            return res.json({
                status:"success",
                token
            });

        }

        res.json({
            status:"fail"
        });

    });

});

app.get("/visitors-in",(req,res)=>{

    db.query("SELECT * FROM visitor_in ORDER BY id DESC",(err,result)=>{

        if(err) return res.status(500).json(err);

        res.json(result);

    });

});

app.post("/visitors-in",(req,res)=>{

    const sql = `
    INSERT INTO visitor_in
    (visitor_name,phone,purpose,check_in_time,date)
    VALUES(?,?,?,?,?)
    `;

    db.query(
        sql,
        [
            req.body.visitor_name,
            req.body.phone,
            req.body.purpose,
            req.body.check_in_time,
            req.body.date
        ],
        (err,result)=>{

            if(err) return res.status(500).json(err);

            res.json({
                message:"Visitor checked in",
                id:result.insertId
            });

        }
    );

});

app.put("/visitors-in/:id",(req,res)=>{

    const sql = `
    UPDATE visitor_in
    SET visitor_name = ?, phone = ?, purpose = ?
    WHERE id = ?
    `;

    db.query(
        sql,
        [
            req.body.visitor_name,
            req.body.phone,
            req.body.purpose,
            req.params.id
        ],
        (err,result)=>{

            if(err) return res.status(500).json(err);

            res.json({
                message: "Visitor updated",
                id: req.params.id
            });

        }
    );

});

app.delete("/visitors-in/:id",(req,res)=>{

    db.query("DELETE FROM visitor_out WHERE visitor_in_id=?",[req.params.id],(outErr)=>{

        if(outErr) return res.status(500).json(outErr);

        db.query("DELETE FROM visitor_in WHERE id=?",[req.params.id],(inErr)=>{

            if(inErr) return res.status(500).json(inErr);

            res.json({
                message:"Visitor check in deleted"
            });

        });

    });

});

app.get("/visitors-out",(req,res)=>{

    const sql = `
    SELECT
        visitor_out.id,
        visitor_out.visitor_in_id,
        visitor_in.visitor_name,
        visitor_in.phone,
        visitor_in.purpose,
        visitor_in.check_in_time,
        visitor_out.check_out_time,
        visitor_out.date
    FROM visitor_out
    INNER JOIN visitor_in ON visitor_in.id = visitor_out.visitor_in_id
    ORDER BY visitor_out.id DESC
    `;

    db.query(sql,(err,result)=>{

        if(err) return res.status(500).json(err);

        res.json(result);

    });

});

app.post("/visitors-out",(req,res)=>{

    const checkSql = "SELECT id FROM visitor_out WHERE visitor_in_id=? ORDER BY id DESC LIMIT 1";

    db.query(checkSql,[req.body.visitor_in_id],(checkErr,existing)=>{

        if(checkErr) return res.status(500).json(checkErr);

        if(existing.length > 0){

            const updateSql = "UPDATE visitor_out SET check_out_time=?, date=? WHERE id=?";

            return db.query(updateSql,[req.body.check_out_time,req.body.date,existing[0].id],(updateErr)=>{

                if(updateErr) return res.status(500).json(updateErr);

                res.json({
                    message:"Visitor check out updated",
                    id:existing[0].id
                });

            });
        }

        const insertSql = `
        INSERT INTO visitor_out
        (visitor_in_id,check_out_time,date)
        VALUES(?,?,?)
        `;

        db.query(
            insertSql,
            [
                req.body.visitor_in_id,
                req.body.check_out_time,
                req.body.date
            ],
            (err,result)=>{

                if(err) return res.status(500).json(err);

                res.json({
                    message:"Visitor checked out",
                    id:result.insertId
                });

            }
        );

    });

});

app.put("/visitors-out/:id",(req,res)=>{

    const sql = `
    UPDATE visitor_out
    SET visitor_in_id = ?, check_out_time = ?, date = ?
    WHERE id = ?
    `;

    db.query(
        sql,
        [
            req.body.visitor_in_id,
            req.body.check_out_time,
            req.body.date,
            req.params.id
        ],
        (err,result)=>{

            if(err) return res.status(500).json(err);

            res.json({
                message: "Visitor check out updated",
                id: req.params.id
            });

        }
    );

});

app.delete("/visitors-out/:id",(req,res)=>{

    db.query("DELETE FROM visitor_out WHERE id=?",[req.params.id],(err)=>{

        if(err) return res.status(500).json(err);

        res.json({
            message:"Visitor check out deleted"
        });

    });

});

app.get("/visitor-report",(req,res)=>{

    const sql = `
    SELECT
        visitor_in.id,
        visitor_in.visitor_name,
        visitor_in.phone,
        visitor_in.purpose,
        visitor_in.check_in_time,
        latest_out.check_out_time,
        visitor_in.date
    FROM visitor_in
    LEFT JOIN (
        SELECT visitor_out.*
        FROM visitor_out
        INNER JOIN (
            SELECT visitor_in_id, MAX(id) AS latest_id
            FROM visitor_out
            GROUP BY visitor_in_id
        ) AS latest
        ON latest.latest_id = visitor_out.id
    ) AS latest_out ON visitor_in.id = latest_out.visitor_in_id
    ORDER BY visitor_in.id DESC
    `;

    db.query(sql,(err,result)=>{

        if(err) return res.status(500).json(err);

        res.json(result);

    });

});

app.get("/dashboard-summary",(req,res)=>{

    const summarySql = `
    SELECT
        (SELECT COUNT(*) FROM visitor_in) AS totalVisitors,
        (SELECT COUNT(DISTINCT visitor_in_id) FROM visitor_out) AS checkedOut,
        (
            SELECT COUNT(*)
            FROM visitor_in
            LEFT JOIN visitor_out ON visitor_in.id = visitor_out.visitor_in_id
            WHERE visitor_out.id IS NULL
        ) AS stillInside
    `;

    const chartSql = `
    SELECT purpose AS name, COUNT(*) AS total
    FROM visitor_in
    GROUP BY purpose
    ORDER BY total DESC
    LIMIT 8
    `;

    db.query(summarySql,(summaryErr,summaryResult)=>{

        if(summaryErr) return res.status(500).json(summaryErr);

        db.query(chartSql,(chartErr,chartResult)=>{

            if(chartErr) return res.status(500).json(chartErr);

            res.json({
                ...summaryResult[0],
                chart:chartResult
            });

        });

    });

});

app.listen(5000,()=>{

    console.log("Server Running On Port 5000");

});
