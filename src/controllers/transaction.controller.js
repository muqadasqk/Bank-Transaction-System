const transactionModel=require('../model/transaction.model');
const ledgerModel=require('../model/ledger.model');
const accountModel=require('../model/account.model');
const mongoose=require('mongoose');
const emailService=require('../services/email.service');

async function createTransaction(req,res){
    /**
     * 1.Validate request
     */
    const { fromAccount, toAccount, amount, idempotencyKey }=req.body;
    if(!fromAccount || !toAccount || !amount || !idempotencyKey){
        return res.status(400).json({
            message:'fromAccount, toAccount, amount, and idempotency are required'
        })
    }
    const fromUserAccount=await accountModel.findOne({
        _id:fromAccount
    });
     const toUserAccount=await accountModel.findOne({
        _id:toAccount
    });
    if(!fromUserAccount || !toUserAccount){
        return res.status(400).json({
            message:'Invalid fromAccount or toAccount'
        })
    }

    /**
     * 2.Validate idmepotencyKey
     */
   const isTransactionAlreadyExists = await transactionModel.findOne({
    idempotencyKey:idempotencyKey
});

if (isTransactionAlreadyExists) {

    if (isTransactionAlreadyExists.status === "COMPLETED") {
        return res.status(200).json({
            message: "Transaction already completed",
            transaction: isTransactionAlreadyExists
        });
    }

    if (isTransactionAlreadyExists.status === "PENDING") {
        return res.status(200).json({
            message: "Transaction is still processing"
        });
    }

    if (isTransactionAlreadyExists.status === "FAILED") {
        return res.status(500).json({
            message: "Transaction processing failed, try again"
        });
    }

    if (isTransactionAlreadyExists.status === "REVERSED") {
        return res.status(500).json({
            message: "Transaction processing reversed, try again"
        });
    }

}

    /**
     * 3.Check amount status
     */
    if(fromUserAccount.status!=='ACTIVE' && toUserAccount.status!=='ACTIVE'){
        return res.status(400).json({
            message:'Both fromAccount and toAccount must be ACTIVE to process transaction'
        })
    }
    /**
     * 4.Derive sender balance from ledger
     */
    const balance=await fromUserAccount.getBalance();

    if(balance<amount){
        return res.status(400).json({
            message:`Insufficient balance. Current balance is ${balance}.Requested amount is ${amount}.`
        })
    }
    let transaction;

   try {
     /**
     * 5.Creating Transaction (PENDING)
     */
    const session=await mongoose.startSession();
    session.startTransaction();

     transaction=(await transactionModel.create([{
        fromAccount,
        toAccount,
        amount,
        idempotencyKey,
        status:'PENDING'
    }],{ session }))[0];
    /**
 * 7.Create DEBIT ledger entry
 */
const debitLedgerEntry=await ledgerModel.create([{
        account:fromAccount,
        amount:amount,
        transaction:transaction._id,
        type:'DEBIT'
    }],{ session });

    await(()=>{
        return new Promise((resolve)=>setTimeout(resolve,15*1000))
    })()

/**
 * 6.Create CREDIT ledger entry
 */
    const creditLedgerEntry=await ledgerModel.create([{
        account:toAccount,
        amount:amount,
        transaction:transaction._id,
        type:'CREDIT'
    }],{ session });

/**
 * 8. Mark the transaction completed
 */
await transactionModel.findOneAndUpdate(
    { _id:transaction._id},
    { status:"COMPLETED"},
    { session }
)
/**
 * 9.Commit MongoDB session
 */
await session.commitTransaction();
session.endSession();
    
   } catch (error) {
    return res.status(400).json({
        message:'Transaction is pending, try again later'
    })
   }

/**
 * 10.Send email notification
 */
await emailService.sendTransactionEmail(req.user.email, req.user.name, amount, toAccount)
res.status(201).json({
    message:'Transaction completed',
    transaction:transaction
})
}

async function createInitialFundsTransaction(req,res){
    const { toAccount, amount, idempotencyKey}=req.body;
    if(!toAccount || !amount || !idempotencyKey){
        return res.status(400).json({
            message:'toAccount, amount & idempotencyKey are required.'
        })
    }
    const toUserAccount=await accountModel.findOne({
        _id:toAccount
    });
    if(!toUserAccount){
        return res.status(400).json({
            message:'Invalid toAccount'
        })
    }

    const fromUserAccount=await accountModel.findOne({
        user:req.user._id

    });
    if(!fromUserAccount){
        return res.status(400).json({
            message:'System User account not found.'
        })
    }

     const session=await mongoose.startession();
    session.startTransaction();

    const transaction=new transactionModel({
        fromAccount:fromUserAccount._id,
        toAccount,
        amount,
        idempotencyKey,
        status:'PENDING'
    });

    const debitLedgerEntry=await ledgerModel.create([{
        account:fromUserAccount._id,
        amount:amount,
        transaction:transaction._id,
        type:'DEBIT'
    }],{ session });

    const creditLedgerEntry=await ledgerModel.create([{
        account:toAccount,
        amount:amount,
        transaction:transaction._id,
        type:'CREDIT'
    }],{ session });

    transaction.status='COMPLETED';
await transaction.save({ session });

await session.commitTransaction();
session.endSession();

return res.status(201).json({
    message:'Initial funds transaction completed successfully',
    transaction:transaction
})

}

module.exports={
    createTransaction,
    createInitialFundsTransaction
}